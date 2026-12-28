using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    /// <summary>xi-note-infm-v1 (jacob 12-23 "시즌결산에는 베스트11 2-3줄 평도 있음 좋겠오" · "Mvp나 특별한 선수들은 좀더 길게"): the note under
    /// each best-XI player of the in-FM recap. A straight port of the app's live/mod-xinote.js info() (xi-note-v1 afa33334) so both recaps
    /// write the same words: same weights, same sentences, same variant pick (seed of name|season). Only this player's own records of this
    /// season; a sentence appears only when its record exists. The app's filed match goals (decisive, late, braces, partners) live in the
    /// app's own store and are not read here. System only.</summary>
    internal static class XiNote
    {
        internal sealed class Note { internal string Tag = ""; internal bool Long; internal string[] Lines = Array.Empty<string>(); internal string Text => string.Join(" ", Lines); }

        internal sealed class MonthLine { internal string M; internal int Apps, G, A; internal double R; }

        internal sealed class Season
        {
            internal readonly PlayerSeason[] Squad; internal readonly int Played, TeamGoals;
            internal readonly PlayerSeason TopG, TopA, TopR, TopM, Disc;
            internal readonly string Pots;   // v13: the recap's own 시즌 MVP (PlayerOfTheSeason), so the cards never name a second one
            internal readonly string Key;
            internal readonly bool ClubMvp;
            internal readonly Dictionary<string, List<MonthLine>> Months = new(StringComparer.Ordinal);
            internal readonly Dictionary<string, List<string>> Awards = new(StringComparer.Ordinal);
            internal readonly Dictionary<string, Dictionary<string, double>> Detail = new(StringComparer.Ordinal);
            internal readonly Dictionary<string, TransferDeal> Arrivals = new(StringComparer.Ordinal);
            internal readonly Func<double, string> Money;


            internal Season(SeasonData d, string statsJson, Func<double, string> money)
            {
                Money = money; Key = d.Season ?? "";
                Squad = (d.Players ?? new List<PlayerSeason>()).Where(p => p != null && !string.IsNullOrWhiteSpace(p.Name)).ToArray();
                int maxApps = Squad.Length == 0 ? 0 : Squad.Max(p => p.Appearances);
                int status = d.CompetitiveMatches > 0 ? d.CompetitiveMatches : maxApps;
                Played = Math.Min(status, maxApps > 0 ? maxApps : status);
                // v14 (PC c903ebfa: '팀이 넣은 60골' under a '63골' title): the team's goals are its matches' goals (own goals by the other
                // side count), the players' sum only when no match list was read
                int fromGames = (d.Matches ?? new List<MatchResult>()).Where(m => m != null && !m.Friendly).Sum(m => m.GoalsFor);
                TeamGoals = Math.Max(fromGames, Squad.Sum(p => p.Goals));
                var reg = Squad.Where(p => p.Appearances >= Math.Max(3, Played * .3) && p.AverageRating > 0).ToArray();
                PlayerSeason By(IEnumerable<PlayerSeason> list, Func<PlayerSeason, double> f) => list.OrderByDescending(f).FirstOrDefault();   // stable, like the app's sort
                TopG = By(Squad, p => p.Goals); TopA = By(Squad, p => p.Assists); TopR = By(reg, p => p.AverageRating); TopM = By(Squad, p => p.Minutes);
                Disc = By(reg.Where(p => p.Age > 0 && p.Age <= 21 && p.Appearances >= Played * .4 && p.AverageRating >= 6.9 && p != TopR), p => p.AverageRating);
                foreach (var m in d.RecapMonths ?? new List<MonthBook.Month>())
                    foreach (var r in m?.players ?? new List<MonthBook.Line>())
                    {
                        if (r?.name == null) continue;
                        string month = (m.month ?? "").Length >= 7 ? m.month.Substring(5, 2) : "";
                        if (!Months.TryGetValue(Clean(r.name), out var list)) Months[Clean(r.name)] = list = new List<MonthLine>();
                        list.Add(new MonthLine { M = month, Apps = r.apps, G = r.goals, A = r.assists, R = r.rating ?? 0 });
                    }
                foreach (var a in d.Awards ?? new List<SeasonAward>())
                {
                    if (a == null || string.IsNullOrWhiteSpace(a.Recipient)) continue;
                    if (!Awards.TryGetValue(Clean(a.Recipient), out var list)) Awards[Clean(a.Recipient)] = list = new List<string>();
                    list.Add(a.Name ?? "");
                }
                Pots = d.PlayerOfTheSeason?.Name is string potsName ? Clean(potsName) : null;
                ClubMvp = (d.Awards ?? new List<SeasonAward>()).Any(a => a != null && (a.Name ?? "").Contains("MVP"));
                foreach (var t in d.Arrivals ?? new List<TransferDeal>()) if (t?.Player != null) Arrivals[Clean(t.Player)] = t;
                ReadDetail(statsJson);
            }

            private void ReadDetail(string json)
            {
                if (string.IsNullOrWhiteSpace(json)) return;
                try
                {
                    using var doc = JsonDocument.Parse(json);
                    if (!doc.RootElement.TryGetProperty("players", out var list) || list.ValueKind != JsonValueKind.Array) return;
                    foreach (var row in list.EnumerateArray())
                    {
                        if (row.ValueKind != JsonValueKind.Object || !row.TryGetProperty("name", out var name) || name.ValueKind != JsonValueKind.String ||
                            !row.TryGetProperty("s", out var s) || s.ValueKind != JsonValueKind.Object) continue;
                        var values = new Dictionary<string, double>(StringComparer.Ordinal);
                        foreach (var f in s.EnumerateObject()) if (f.Value.ValueKind == JsonValueKind.Number && f.Value.TryGetDouble(out double x) && double.IsFinite(x)) values[f.Name] = x;
                        Detail[Clean(name.GetString())] = values;
                    }
                }
                catch (JsonException) { }
            }
        }

        private static string Clean(string s) => (s ?? "").Replace('\n', ' ').Replace('\r', ' ').Trim();
        private static string R2(double v) => v.ToString("0.00", CultureInfo.InvariantCulture);
        private static string R1(double v) => v.ToString("0.0", CultureInfo.InvariantCulture);
        private static int Seed(string t) { int h = 7; foreach (char ch in t) h = (h * 31 + ch) % 99991; return h; }
        private static string Frac(double x) => x >= .45 ? "절반 가까이" : x >= .3 ? "3분의 1" : x >= .22 ? "4분의 1" : x >= .17 ? "5분의 1" : "";
        private static char Group(PlayerSeason p) => p.PositionLine switch { 0 => 'G', 1 => 'D', 2 => 'M', 3 or 4 => 'A', _ => GroupOf(p.Position) };
        private static char GroupOf(string pos)
        {
            string s = (pos ?? "").ToUpperInvariant();
            if (s.Contains("GK")) return 'G';
            if (Regex.IsMatch(s, "^(D|WB|SW)|[^A]?[DL]B|CB")) return 'D';
            return Regex.IsMatch(s, "ST|CF|^F|AM[LR]?|^[LR]W|^W") && !Regex.IsMatch(s, "DM|^M[CLR]?$") ? 'A' : 'M';
        }

        /// <summary>One player written alone (anyone outside the eleven).</summary>
        internal static Note For(Season c, PlayerSeason p) => Write(c, p, null);

        /// <summary>xi-note-v1b: the eleven written together, the special ones first and then by rating, so a sentence
        /// frame used on one card is said in its next wording on the next card, or left out once the wordings run out.</summary>
        internal static Dictionary<PlayerSeason, Note> Plan(Season c, IList<PlayerSeason> xi)
        {
            var plan = new Dictionary<PlayerSeason, Note>();
            if (c == null || xi == null) return plan;
            var used = new Dictionary<string, int>(StringComparer.Ordinal);
            foreach (var o in xi.Select((q, i) => (q, i, r: Rank(Write(c, q, null).Tag))).Where(o => o.q != null)
                .OrderBy(o => o.r).ThenByDescending(o => o.q.AverageRating).ThenBy(o => o.i))
                if (!plan.ContainsKey(o.q)) plan[o.q] = Write(c, o.q, used);
            return plan;
        }

        private static Note Write(Season c, PlayerSeason p, Dictionary<string, int> used)
        {
            var note = new Note();
            if (c == null || p == null || string.IsNullOrWhiteSpace(p.Name)) return note;
            string n = Clean(p.Name); char g = Group(p); int sd = Seed(n + "|" + c.Key);
            string Pick(string[] list, int salt = 0) => list[(sd + salt * 13) % list.Length];
            int G = p.Goals, A = p.Assists, apps = p.Appearances; double R = p.AverageRating > 0 ? p.AverageRating : 0;
            var F = new List<(int W, string[] V, string K)>();
            void Add(int w, string t, string k = "") { if (!string.IsNullOrEmpty(t)) F.Add((w, new[] { t }, k)); }
            void Say(int w, string k, params string[] v) => F.Add((w, v, k));   // a sentence frame with its wordings

            c.Awards.TryGetValue(n, out var aw); aw ??= new List<string>();
            bool mvpAw = aw.Any(a => a.Contains("MVP") || a.Contains("올해의 선수"));
            bool pots = c.Pots != null ? string.Equals(c.Pots, n, StringComparison.Ordinal) : c.TopR == p;
            string tag = mvpAw || (!c.ClubMvp && pots) ? "시즌 MVP"
                : c.TopG == p && G >= 5 ? "득점왕" : c.TopA == p && A >= 5 ? "도움왕" : c.Disc == p ? "올해의 발견" : "";
            if (tag == "시즌 MVP" && c.TopR != p) Add(100, apps + "경기 평균 평점 " + R2(R) + ". 이번 시즌 이 팀의 MVP예요.");
            else if (tag == "시즌 MVP") Add(100, Pick(new[] { "이번 시즌 팀에서 가장 꾸준히 잘한 선수예요. " + apps + "경기를 뛰는 동안 평균 평점이 " + R2(R) + "로 누구보다 높았어요.", apps + "경기 평균 평점 " + R2(R) + ". 한 해를 통틀어 이 팀의 첫 번째 이름이었어요." }));
            if (tag == "득점왕") Add(100, Pick(new[] { "팀 최다 득점자예요. " + apps + "경기에서 " + G + "골을 넣었어요.", "골이 필요할 때 가장 먼저 찾은 선수예요. " + G + "골로 팀 내 1위에 올랐어요." }));
            if (tag == "도움왕") Add(100, Pick(new[] { "동료의 골을 가장 많이 만들어 준 선수예요. 도움 " + A + "개로 팀 내 1위예요.", "도움 " + A + "개, 팀에서 가장 많아요. 마지막 패스는 대개 이 선수 몫이었어요." }));
            if (tag == "올해의 발견") Add(100, Pick(new[] { p.Age + "세에 " + apps + "경기를 뛰며 주전 자리를 잡았어요. 평점(" + R2(R) + ")은 나이를 잊게 하는 숫자예요.", "아직 " + p.Age + "세인데 벌써 " + apps + "경기예요. 올해 이 팀이 얻은 가장 큰 수확 가운데 하나예요." }));

            double share = c.TeamGoals > 0 ? (double)G / c.TeamGoals : 0; string fr = Frac(share);
            if (g != 'G' && G >= 3 && fr != "" && tag != "득점왕") Add(70, "팀 골의 " + fr + "이 이 선수 발에서 나왔어요(" + G + "골).");
            else if (tag == "득점왕" && fr != "") Add(72, "팀이 넣은 " + c.TeamGoals + "골 가운데 " + fr + "을 혼자 책임졌어요.");
            if (g != 'G' && G >= 3 && A >= 3 && tag != "득점왕" && tag != "도움왕") Add(66, Pick(new[] { "넣는 일과 만드는 일을 다 했어요. " + G + "골에 도움 " + A + "개예요.", G + "골과 도움 " + A + "개, 공격 포인트가 " + (G + A) + "개예요." }));
            else if (g == 'D' && G + A >= 3) Say(60, "defpts", "수비수인데 공격 포인트가 " + (G + A) + "개(" + G + "골 " + A + "도움)나 돼요.", "막는 일만 하지 않았어요. " + G + "골 " + A + "도움으로 공격도 거들었어요.", "뒤에서 올라와 만든 공격 포인트가 " + (G + A) + "개예요(" + G + "골 " + A + "도움).");
            else if (g != 'G' && A >= 4 && tag != "도움왕") Add(58, "도움 " + A + "개로 동료들의 골을 거들었어요.");
            else if (g == 'A' && G > 0 && G < 3 && apps >= 8) Add(30, apps + "경기 " + G + "골로 골 수는 아쉬웠지만, 평점(" + R2(R) + ")이 말하듯 경기 안에서 한 일이 많았어요.");

            if (c.Detail.TryGetValue(n, out var s))
            {
                bool Has(string k, out double v) => s.TryGetValue(k, out v);
                if (g == 'G')
                {
                    if (Has("cs", out var cs) && cs >= 2) Add(75, "무실점 경기가 " + cs + "번이에요." + (Has("svp", out var sv) && sv > 0 ? " 선방률은 " + Math.Round(sv) + "%예요." : ""));
                    else if (Has("svp", out var sv2) && sv2 > 0) Add(60, "유효 슈팅의 " + Math.Round(sv2) + "%를 막아 냈어요.");
                    if (Has("xgp", out var xgp) && xgp >= 1) Add(57, "기대 실점보다 " + R1(xgp) + "골을 덜 내줬어요. 골키퍼가 따낸 승점이 있다는 뜻이에요.");
                }
                if (g == 'D')
                {
                    if (Has("int", out var i1) && Has("tkc", out var t1) && i1 + t1 >= 20) Add(56, "가로채기 " + i1 + "번, 태클 성공 " + t1 + "번으로 상대 공격을 먼저 끊었어요.");
                    if (Has("hdc", out var hd) && hd >= 20) Add(50, "공중볼을 " + hd + "번 따냈어요.");
                }
                if (g == 'M')
                {
                    if (Has("kp", out var kp) && kp >= 10) Add(56, "슈팅으로 이어진 패스가 " + kp + "개예요. 공격이 이 선수를 거쳐 갔어요.");
                    if (Has("pcp", out var pcp) && pcp >= 88 && Has("pa", out var pa) && pa >= 200) Add(48, "패스 성공률 " + Math.Round(pcp) + "%로 공을 잃는 일이 드물었어요.");
                    if (Has("int", out var i2) && Has("tkc", out var t2) && i2 + t2 >= 25) Add(50, "태클과 가로채기를 합쳐 " + (i2 + t2) + "번, 중원의 궂은일도 맡았어요.");
                }
                if (g == 'A' || g == 'M')
                {
                    if (Has("xg", out var xg) && xg >= 2 && G - xg >= 1.5) Add(63, "기대 득점은 " + R1(xg) + "골인데 " + G + "골을 넣었어요. 어려운 기회를 골로 바꿨다는 뜻이에요.");
                    else if (Has("xg", out var xg2) && xg2 - G >= 2.5 && G >= 2) Add(45, "기대 득점(" + R1(xg2) + ")보다 골이 적었어요. 기회는 충분히 만들었으니 다음 시즌 숫자는 더 오를 수 있어요.");
                    if (Has("drb", out var drb) && drb >= 25) Add(44, "드리블 돌파를 " + drb + "번 성공했어요.");
                }
            }

            var M = c.Months.TryGetValue(n, out var ml) ? ml.Where(x => x.Apps > 0).ToList() : new List<MonthLine>();
            if (M.Count >= 4)
            {
                int h = M.Count / 2;
                double Avg(IEnumerable<MonthLine> L) { double a = 0, w = 0; foreach (var x in L) if (x.R > 0) { a += x.R * x.Apps; w += x.Apps; } return w > 0 ? a / w : 0; }
                double r1 = Avg(M.Take(h)), r2h = Avg(M.Skip(h));
                if (r1 > 0 && r2h > 0 && r2h - r1 >= .25) Say(68, "rise", "후반기에 더 좋아졌어요. 평점이 전반기 " + R2(r1) + "에서 후반기 " + R2(r2h) + "로 올랐어요.", "시즌이 갈수록 살아났어요(평점 " + R2(r1) + " → " + R2(r2h) + ").", "봄이 되자 다른 선수가 됐어요. 전반기 평점 " + R2(r1) + ", 후반기 " + R2(r2h) + ".");
                else if (r1 > 0 && r2h > 0 && r1 - r2h >= .25) Say(61, "fall", "전반기(평점 " + R2(r1) + ")가 후반기(" + R2(r2h) + ")보다 좋았어요. 후반기에 다시 끌어올리는 것이 숙제예요.", "출발이 가장 좋았던 선수예요. 다만 평점이 " + R2(r1) + "에서 " + R2(r2h) + "로 내려온 후반기는 아쉬워요.");
                else if (r1 > 0 && r2h > 0 && Math.Abs(r1 - r2h) < .1 && R >= 7) Say(40, "even", "전반기와 후반기 평점이 거의 같아요(" + R2(r1) + ", " + R2(r2h) + "). 기복이 없었어요.", "8월에도 4월에도 같은 선수였어요(전반기 " + R2(r1) + ", 후반기 " + R2(r2h) + ").");
            }
            var bm = M.Where(x => x.Apps >= 2).OrderByDescending(x => x.G * 2 + x.A + x.R).FirstOrDefault();
            int.TryParse(bm?.M, out int bmMonth);
            if (bm != null && M.Count >= 2 && (bm.G >= 3 || bm.G + bm.A >= 4)) Add(59, bmMonth + "월이 가장 뜨거웠어요. 그달에만 " + (bm.G > 0 ? bm.G + "골" : "") + (bm.G > 0 && bm.A > 0 ? " " : "") + (bm.A > 0 ? bm.A + "도움" : "") + "이에요.");
            else if (bm != null && M.Count >= 3 && bm.R >= 7.6 && g != 'A') Say(42, "peak", bmMonth + "월 평점은 " + R2(bm.R) + "까지 올라갔어요.", "가장 좋았던 달은 " + bmMonth + "월이에요(평점 " + R2(bm.R) + ").");

            bool ever = false;
            var aws = aw.Where(a => !a.Contains("MVP") || tag != "시즌 MVP").ToList();
            if (aws.Count > 0)
            {
                var names = aws.Where(x => x != "").Distinct().ToList();
                Add(74, names.Count == 1 && aws.Count > 1 ? "‘" + names[0] + "’ 수상이 " + aws.Count + "번이에요." : "받은 상: " + string.Join(", ", names.Take(3)) + ".");
            }
            if (c.TopM == p && p.Minutes > 0 && c.Played >= 5) Add(54, "팀에서 가장 오래 뛰었어요(" + p.Minutes.ToString("N0", CultureInfo.InvariantCulture) + "분).");
            else if (apps >= c.Played * .9 && apps <= c.Played && c.Played >= 8) {   // v13: apps count every cup, Played may not (web "46경기 가운데 48경기")
                ever = true; Say(46, "ever", c.Played + "경기 가운데 " + apps + "경기에 나섰어요. 감독이 거의 매번 이름을 적었어요.", "빠진 경기가 " + (c.Played - apps) + "번뿐이에요. 거의 모든 경기에 이름을 올렸어요.", apps + "경기 출전, 명단에서 이름이 빠진 날을 찾기가 더 어려워요."); }
            else if (apps > 0 && apps < c.Played * .5 && R >= 7.2) Say(47, "few", "출전은 " + apps + "경기로 많지 않았지만 나올 때마다 평점 " + R2(R) + "만큼 해 줬어요.", apps + "경기만 뛰고도 베스트 11에 들었어요. 나온 경기의 평점(" + R2(R) + ")이 그만큼 높았어요.");
            c.Arrivals.TryGetValue(n, out var inn);
            if (inn != null || p.JoinedMidSeason)
                Add(65, inn?.Loan == true ? "임대로 온 선수가 베스트 11에 들었어요." :
                    inn != null && inn.Fee > 0 && c.Money != null ? "이번 시즌에 " + c.Money(inn.Fee) + "에 데려온 선수예요. 첫해에 바로 베스트 11에 들어 값을 했어요." :
                    "이번 시즌에 새로 온 선수인데 첫해부터 베스트 11이에요.");
            if (p.Age >= 32 && R >= 7) Add(49, p.Age + "세에도 평점 " + R2(R) + ". 나이는 숫자일 뿐이었어요.");
            else if (p.Age > 0 && p.Age <= 21 && tag != "올해의 발견") Say(49, "young", "아직 " + p.Age + "세예요. 다음 시즌이 더 기대되는 이유예요.", p.Age + "세, 이 팀에서 보낼 시간이 아직 많이 남았어요.", "나이는 " + p.Age + "세. 올해가 끝이 아니라 시작에 가까워요.");
            if (tag != "시즌 MVP" && c.TopR != p && R > 0)
            {
                int rk = c.Squad.Count(q => q.AverageRating > R && q.Appearances >= Math.Max(3, c.Played * .3)) + 1;
                if (rk == 2 || rk == 3) Say(51, "rank", "평균 평점 " + R2(R) + ", 팀에서 " + rk + "번째로 높은 숫자예요.", "꾸준함으로 보면 팀에서 " + rk + "번째예요(평균 평점 " + R2(R) + ").");
            }
            int starts = p.Starts ?? 0;
            if (starts > 0 && apps > 0 && !ever)
            {
                if (starts >= apps) Say(20, "starts", "나선 " + apps + "경기 모두 선발이었어요.");
                else Say(20, "starts", apps + "경기 가운데 " + starts + "번을 선발로 나섰어요.", "선발로 " + starts + "번, 교체로 " + (apps - starts) + "번 나섰어요.");
            }
            // The app's 능력치 성장 sentences (grow/shrink) need its season growth record, which lives only in the app.
            if (apps > 0) Say(10, "base", apps + "경기 평균 평점 " + R2(R) + "로 베스트 11 자리를 지켰어요.", "평균 평점 " + R2(R) + ", 자리를 맡기기에 충분한 한 해였어요.", "눈에 띄는 숫자는 적어도 평점 " + R2(R) + "로 제 몫을 했어요.");
            else Say(10, "base", "기록이 더 쌓이면 평이 채워져요.");
            note.Tag = tag; note.Long = tag != "";
            int max = tag != "" ? 5 : 3;
            var lines = new List<string>(); var left = new List<(int W, string[] V, string K)>();
            foreach (var x in F.Select((x, i) => (x, i)).OrderByDescending(t => t.x.W).ThenBy(t => t.i).Select(t => t.x))   // stable like the app's sort
            {
                if (lines.Count >= max || (x.K == "base" || x.K == "starts") && lines.Count >= 2) continue;
                if (x.K == "") { lines.Add(x.V[sd % x.V.Length]); continue; }
                int k = used != null && used.TryGetValue(x.K, out int u) ? u : 0;
                if (k < x.V.Length) { lines.Add(x.V[k]); if (used != null) used[x.K] = k + 1; }
                else left.Add(x);
            }
            foreach (var x in left) if (lines.Count < 2) lines.Add(x.V[(used != null && used.TryGetValue(x.K, out int u) ? u : 0) % x.V.Length]);
            note.Lines = lines.ToArray();
            return note;
        }

        // xi-note-v1c: 왜 이 등급, two short lines in plain words from the grading's own parts (label, value, max): the part that
        // earned the most of its points and the one that earned the least. Nothing is recomputed, so it never disagrees with the grade.
        private static readonly Dictionary<string, string[]> Why = new(StringComparer.Ordinal)
        {
            ["평점"] = new[] { "평균 평점이 높아요", "평균 평점이 조금 아쉬워요" },
            ["포지션 순위"] = new[] { "같은 자리 선수들보다 평점이 높아요", "같은 자리 선수들보다 평점이 낮아요" },
            ["개인 기록"] = new[] { "자리에 맞는 세부 기록이 팀에서 손꼽혀요", "자리에 맞는 세부 기록은 더 올릴 수 있어요" },
            ["출전 시간"] = new[] { "뛴 시간이 많아요", "뛴 시간에서는 점수를 덜 받았어요" },
            ["팀 성적"] = new[] { "팀 성적이 좋았어요", "팀 성적에서는 점수를 덜 받았어요" },
            ["득점 보너스"] = new[] { "골을 많이 넣어 점수를 더 받았어요", "" },
            ["개인 수상"] = new[] { "상을 받아 점수를 더 받았어요", "" },
        };

        internal static string[] WhyLines(MeritPlayer m)
        {
            if (m == null || string.IsNullOrEmpty(m.Grade)) return Array.Empty<string>();
            var P = (m.Parts ?? Array.Empty<MeritPart>()).Where(x => x != null && x.Label != null && Why.ContainsKey(x.Label) && !double.IsNaN(x.Value) && !double.IsInfinity(x.Value) && x.Max > 0)
                .Select(x => (L: x.Label, V: x.Value, M: x.Max, R: x.Value / x.Max)).ToList();
            string Pts((string L, double V, double M, double R) x) => " (" + Math.Round(x.V, MidpointRounding.AwayFromZero) + "/" + Math.Round(x.M, MidpointRounding.AwayFromZero) + ")";
            if (P.Count == 0)
                return (m.Reasons ?? Array.Empty<string>()).Take(2).Select(t =>
                {
                    var a = Regex.Split(t ?? "", @"\s{2,}"); var b = (a.Length > 1 ? a[1] : a[0]).Split(" · ");
                    return (a.Length > 1 ? a[0] + ": " : "") + b[^1];
                }).ToArray();
            var top = P.Where(x => x.V > 0).Select((x, i) => (x, i)).OrderByDescending(t => t.x.R).ThenBy(t => t.i).Select(t => t.x).Cast<(string L, double V, double M, double R)?>().FirstOrDefault();
            var low = P.Where(x => Why[x.L][1] != "").Select((x, i) => (x, i)).OrderBy(t => t.x.R).ThenBy(t => t.i).Select(t => t.x).Cast<(string L, double V, double M, double R)?>().FirstOrDefault();
            var o = new List<string>();
            if (top is { } t1) o.Add("＋ " + Why[t1.L][0] + Pts(t1));
            if (low is { } t2 && !(top is { } t3 && t3.L == t2.L)) o.Add(t2.R >= .8 ? "＋ 나머지 항목도 고르게 높아요" : "－ " + Why[t2.L][1] + Pts(t2));
            return o.ToArray();
        }

        internal static int Rank(string tag) => tag switch { "시즌 MVP" => 0, "득점왕" => 1, "도움왕" => 2, "올해의 발견" => 3, _ => 9 };
    }
}
