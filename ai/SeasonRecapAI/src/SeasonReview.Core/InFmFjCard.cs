using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    /// <summary>fjcard-fm (v1 and scorer-r7 v2): the web 득점 카드's numbers, already formatted by mod-fjcard.js goalModel().
    /// The DLL only draws it (ReportPanel.InFmScorer). Absent parts are null. Parsed by InFmFjStore (GPT-74); drawn by GEMINI-68.</summary>
    internal sealed record FjCard
    {
        [JsonPropertyName("v")] public int V { get; init; }
        [JsonPropertyName("col")] public string Col { get; init; }
        [JsonPropertyName("score")] public FjScore Score { get; init; }
        [JsonPropertyName("who")] public FjWho Who { get; init; }
        [JsonPropertyName("tags")] public List<FjTag> Tags { get; init; }
        [JsonPropertyName("wm")] public int? Wm { get; init; }
        [JsonPropertyName("tiles")] public List<FjTile> Tiles { get; init; }
        [JsonPropertyName("race")] public FjRace Race { get; init; }
        [JsonPropertyName("ast")] public FjAst Ast { get; init; }
        [JsonPropertyName("foot")] public FjFoot Foot { get; init; }
        [JsonPropertyName("rank")] public FjRank Rank { get; init; }
        [JsonPropertyName("h")] public int H { get; init; }
        // v2 is still part of the same FjData envelope. Oldest first, including today.
        [JsonPropertyName("form")] public int[] Form { get; init; }
        [JsonPropertyName("graphs")] public FjGraphs Graphs { get; init; }
        [JsonPropertyName("polish")] public FjPolish Polish { get; init; }
        // The optional display receipt is parsed separately. Its absence (older sender)
        // and its explicit null (ordinary goal or correction) are different observations.
        [JsonIgnore] internal FjMoment Moment { get; init; }
        [JsonIgnore] internal long MomentAt { get; init; }
        // Optional, independently validated SCE1 projection. Older v1/v2 cards still work.
        [JsonIgnore] internal FjEasy Easy { get; init; }
    }

    internal sealed record FjMoment(string Word, string Label, string Detail, string Side, string AssistTag)
    {
        public bool AssistLead { get; init; }
        public string Who { get; init; }
        public string Number { get; init; }
        public string Minute { get; init; }
        public int G { get; init; }
        public int? A { get; init; }
        // A late equalizer can win the SM2 title over a brace. Retain the scorer's
        // minutes independently of the title, using the same verified incidents.
        [JsonIgnore] internal string GoalTimes { get; init; }
    }

    // A released goal only. Caller owns the presentation clock and replay/VAR lifetime.
    // Never infer a lead change from the displayed rank tiles (one can be pre-match,
    // and an assist tile can belong to the scorer). Those proofs come from goalModel.
    internal static class FjMoments
    {
        private static bool Same(string a, string b) => !string.IsNullOrWhiteSpace(a) &&
            string.Equals(a.Trim(), b?.Trim(), StringComparison.OrdinalIgnoreCase);

        internal static bool Known(string s)
        {
            if (string.IsNullOrWhiteSpace(s) || s.Length > 128 || s is "없음" or "미상" or "득점자" or "득점자 확인 중" or "자책골" or "도움" ||
                Regex.IsMatch(s, @"(?i)^(unknown|null|none|undefined|n/a)$|[?？…<>]|\.\.\.")) return false;
            bool letter = false;
            foreach (char c in s)
            {
                if (char.IsControl(c)) return false;
                letter |= char.IsLetter(c);
            }
            return letter;
        }

        private static string Last(string s) => s == null ? "" : s[(s.LastIndexOf(' ') + 1)..];

        internal static string Minute(string value)
        {
            value = (value ?? "").Trim().TrimEnd('′', '\'', '’', '분').Replace(" ", "");
            return Regex.IsMatch(value, @"^[0-9]{1,3}(\+[0-9]{1,2})?$") ? value : "";
        }

        private static int Order(string minute)
        {
            string[] parts = minute.Split('+');
            return minute.Length == 0 ? -1 : int.Parse(parts[0], CultureInfo.InvariantCulture) * 100 +
                (parts.Length == 1 ? 0 : int.Parse(parts[1], CultureInfo.InvariantCulture));
        }

        private static bool Shootout(LiveMatch.Detail m, string period)
        {
            static bool Kicks(List<LiveMatch.Inc> rows) =>
                rows?.Exists(i => i?.type is "7" or "8" || Regex.IsMatch(i?.type ?? "", @"(?i)shoot.?out|승부차기")) == true;
            return Regex.IsMatch(period + " " + m.period, @"(?i)shoot|pen|승부|\b(pk|pso)\b|full\s*time") ||
                Regex.IsMatch(m.mscore ?? "", @"(?i)\(\s*\d+\s*[-:]\s*\d+\s*\)|\d+\s*[-:]\s*\d+\s*(p|승부)") ||
                Kicks(m.hInc) || Kicks(m.aInc);
        }

        private static bool Late(string period, string minute)
        {
            string phase = Regex.Replace(period ?? "", @"[\s_-]", "").ToUpperInvariant();
            return Regex.IsMatch(phase, @"SECOND|2ND|후반|^2H$") && !Regex.IsMatch(phase, @"EXTRA|연장|BREAK|INTERVAL")
                && Regex.IsMatch(minute, @"^(8[5-9]|90(\+[0-9]{1,2})?)$");
        }

        // A draw becoming a lead is insufficient. The last two scoring events must
        // both belong to our team. Missing, tied or incomplete chronology is unknown.
        private static bool CameFromBehind(List<LiveMatch.Inc> us, List<LiveMatch.Inc> them, int ours, int opp)
        {
            if (opp < 1 || ours != opp + 1 || us == null || them == null) return false;
            var times = new List<int>();
            int n = 0, latest = -1;
            foreach (var i in us)
            {
                int kind = LiveMatch.GoalIncidentKind(i?.type);
                if (kind == 0) continue;
                int at = Order(Minute(i.time));
                if (kind != 1 || at < 0) return false;
                times.Add(at);
            }
            foreach (var i in them)
            {
                int kind = LiveMatch.GoalIncidentKind(i?.type);
                if (kind == 0) continue;
                int at = Order(Minute(i.time));
                if (kind != 1 || at < 0) return false;
                latest = Math.Max(latest, at);
                ++n;
            }
            if (times.Count != ours || n != opp) return false;
            times.Sort();
            return times[^2] > latest;
        }

        internal static string Shot(string raw)
        {
            string type = Regex.Replace(raw ?? "", @"[\s_-]", "").ToLowerInvariant();
            type = Regex.Replace(type, @"^(?:goalby|goalfrom|goal|골|득점)|(?:goal|scored|converted|성공|골|득점)$", "");
            return type switch {
                "header" or "headed" or "헤딩" or "헤더" => "헤더",
                "pk" or "pen" or "penalty" or "penaltykick" or "페널티" or "페널티킥" or "패널티" or "패널티킥" => "PK",
                "freekick" or "directfreekick" or "프리킥" or "직접프리킥" => "프리킥",
                "longrange" or "longshot" or "중거리" or "박스밖" => "중거리",
                "leftfoot" or "leftfooted" or "왼발" => "왼발",
                "rightfoot" or "rightfooted" or "오른발" => "오른발",
                "rebound" or "리바운드" => "리바운드",
                _ => ""
            };
        }

        internal static FjMoment Resolve(FjCard card, FjData source, int? today, string period,
            int prevOur, int prevOpp, bool preview)
        {
            if (preview)
                return new FjMoment("HAT-TRICK", "해트트릭", "오늘 3골 | 12′ 34′ 56′", "", "") {
                    G = 3, Who = "DOUMBIA", Number = "11", Minute = "56"
                };
            // Cached managed snapshot only. This runs at initial bind / accepted
            // enrichment, never in the animation tick, worker or HTTP consumer.
            var match = LiveMatch.MatchNow;
            var score = card?.Score;
            if (score == null || card.Who == null || match == null || match.done || Same(match.replay, "True") || match.replay == "1" ||
                Shootout(match, period) || !int.TryParse(match.hs, out int h) || !int.TryParse(match.@as, out int a) ||
                h != score.Hs || a != score.As || score.Side is not ("h" or "a")) return null;
            bool home = score.Side == "h";
            int ours = home ? h : a, opp = home ? a : h;
            if (match.mineHome != home || ours <= 0 || ours != prevOur + 1 || opp != prevOpp ||
                (source?.GoalNo is int goalNo && goalNo != ours)) return null;

            string who = (source?.Who ?? card.Who.FaceKey ?? (card.Who.First + " " + card.Who.Last)).Trim();
            string helper = card.Ast?.Name?.Trim();
            if (!Known(who) || Same(who, score.Home) || Same(who, score.Away)) return null;
            if (!Known(helper) || Same(helper, who) || Same(helper, score.Home) || Same(helper, score.Away)) helper = null;
            var last = LiveMatch.LastGoalNow(home);
            bool official = last?.Count == ours;
            // Do not promote a preliminary name-only card or a stale player row.
            // Older clients must identify this exact goal as well as its scorer.
            if (!official && card.MomentAt == 0 &&
                (source?.GoalNo != ours || source.Tdy?.G != today || today == null)) return null;
            if (last?.Count > ours || (official && (last.Value.OwnGoal ||
                !(Same(who, last.Value.Scorer) || Same(card.Who.FaceKey, last.Value.Scorer))))) return null;
            if (official && Minute(last.Value.Min) is { Length: > 0 } released &&
                Minute(score.Min) is { Length: > 0 } shown && released != shown) return null;
            if (official && !Same(helper, last.Value.Assist)) helper = null;
            var men = home ? match.hMen : match.aMen;
            if (men?.FindAll(p => Same(p?.name, who)).Count > 1) return null;
            if (helper != null && men?.FindAll(p => Same(p?.name, helper)).Count > 1) helper = null;

            // The web receipt contains evidence unavailable in the native snapshot
            // (in particular, scoped before/after league tables). Reject a stale
            // player's totals even when the faster scoreboard already matches.
            var us = home ? match.hInc : match.aInc;
            int goals = 0, assists = 0, pair = 0, scorerAssists = 0, helperGoals = 0;
            var strikes = new List<LiveMatch.Inc>();
            if (official && us != null)
            {
                foreach (var i in us)
                {
                    if (LiveMatch.GoalIncidentKind(i?.type) != 1) continue;
                    bool pass = !Same(i.p, i.p2);
                    if (Same(i.p, last.Value.Scorer))
                    {
                        strikes.Add(i);
                        ++goals;
                        if (pass && Same(helper, i.p2)) ++pair;
                    }
                    if (pass && Same(helper, i.p2)) ++assists;
                    if (pass && Same(last.Value.Scorer, i.p2)) ++scorerAssists;
                    if (Same(helper, i.p)) ++helperGoals;
                }
            }
            else
            {
                goals = today ?? 0;
                if (helper != null && Same(helper, source?.Ast)) assists = source?.AstLine?.Tdy ?? 0;
            }
            if (goals <= 0 || goals > ours || assists > ours) return null;
            var wire = card.Moment;
            bool stale = today.HasValue && goals != today || source?.Tdy?.G is int sent && goals != sent;
            if (card.MomentAt > 0 && wire == null && !stale) return null;
            bool accepted = card.MomentAt > 0 && wire?.G == goals && (wire.A ?? 0) == assists;
            if (accepted && (goals < 2 || card.Easy != null)) return wire;
            string marks = "", kindName = "";
            if (strikes.Count == goals)
            {
                strikes.Sort((x, y) => Order(Minute(x.time)).CompareTo(Order(Minute(y.time))));
                if (strikes.TrueForAll(i => Minute(i.time) != ""))
                    marks = string.Join(" ", strikes.ConvertAll(i => Minute(i.time) + "′"));
                if (goals == 3 && Shot(strikes[0].type) is { Length: > 0 } shot && strikes.TrueForAll(i => Shot(i.type) == shot))
                    kindName = shot + " ";
            }
            if (accepted) return marks != "" ? wire with { GoalTimes = marks } : wire;

            string min = Minute(official ? last.Value.Min : null);
            if (min == "") min = Minute(score.Min);
            string goalTime = min.Length > 0 ? min + "′" : "";
            string result = h + "–" + a;
            string before = home ? prevOur + "–" + prevOpp : prevOpp + "–" + prevOur;
            string club = (home ? score.Home : score.Away) ?? "";
            string detail = "오늘 " + goals + "골" + (marks == "" || goals > 6 ? "" : " | " + marks);
            string astLabel = Last(helper);
            FjMoment picked = null;
            void Add(string label, string info, string word = null, bool assist = false, string side = null)
            {
                if (picked == null)
                {
                    string person = assist ? helper : who;
                    var player = men?.Find(p => Same(p?.name, person));
                    picked = new FjMoment(word ?? label, label, info, "", assist ? label : "") {
                        G = goals, A = assists > 0 ? assists : null, AssistLead = assist,
                        Who = Last(person).ToUpperInvariant(), Number = player?.no?.ToString(CultureInfo.InvariantCulture) ?? "",
                        Minute = min, GoalTimes = marks
                    };
                }
                else if (picked.Side == "" && picked.Word != "")
                    picked = picked with { Side = side ?? label, AssistTag = assist ? label : picked.AssistTag };
            }

            if (goals >= 5) Add("오늘 " + goals + "골", goals <= 6 ? marks : "");
            if (goals == 4) Add("포트트릭", detail);
            if (assists >= 4) Add("오늘 " + assists + "도움", (astLabel == "" ? "" : astLabel + " · ") + "오늘 " + assists + "도움", assist: true);
            if (goals == 3) Add(kindName + "해트트릭", detail, "HAT-TRICK");
            if (assists == 3) Add("도움 해트트릭", (astLabel == "" ? "" : astLabel + " · ") + "오늘 3도움", "ASSIST HAT-TRICK", true);
            bool behind = official && CameFromBehind(us, home ? match.aInc : match.hInc, ours, opp);
            if (Late(period, min) && (ours == opp || ours == opp + 1))
            {
                string why = ours == opp ? "동점" : behind ? "역전" : opp == 0 ? "선제" : "앞서가는 골";
                Add("극장골", goalTime + " " + why + " | " + before + " → " + result,
                    side: "극장골 · " + goalTime + " " + why + " " + result);
            }
            else if (behind)
                Add("역전골", (goalTime == "" ? "" : goalTime + " | ") + before + " → " + result,
                    side: ("역전골 · " + goalTime + " " + result).Replace("  ", " "));

            // Current totals only. Never use NextMs, a prior board, an apparent 0
            // from a missing row, or a milestone reached by an earlier goal today.
            int? season = card.Wm ?? source?.Sea?.G;
            if (stale && (today != goals || source?.Sea?.G == season)) season = null;
            int? career = !stale && source?.Tdy?.G == goals ? source?.Car?.G : null;
            if (career < season || career < goals) career = null;
            if (career > 0 && career % 25 == 0) Add("구단 통산 " + career + "골", club);
            int run = source?.Streak ?? 0;
            bool streak = !stale && goals == 1 && run >= 3 && run <= (career ?? season);
            if (streak && run >= 5) Add(run + "경기 연속 골", "오늘 첫 골");
            if (season >= goals && season is 10 or 15 or 20 or 25 or 30 or 35 or 40 or 50 or 60)
                Add("시즌 " + season + "호 골", season == 10 ? "이번 시즌 두 자릿수 득점" :
                    source?.Sea?.Apps > 0 ? source.Sea.Apps + "경기 출전" : "");
            if (assists > 0 && assists == source?.AstLine?.Tdy && card.Ast?.Line?.Count > 0)
            {
                var line = string.Concat(card.Ast.Line.ConvertAll(x => x.T)).Trim();
                var hit = Regex.Match(line, @"^시즌 (10|15|20)도움$");
                if (hit.Success && int.Parse(hit.Groups[1].Value, CultureInfo.InvariantCulture) >= assists)
                    Add("시즌 " + hit.Groups[1].Value + "호 도움", "오늘 " + assists + "도움", assist: true);
            }
            if (goals == 2)
            {
                // Two in ten minutes or less is its own moment. Same period only: 45+1 and 47 are a break apart.
                string[] two = marks.Replace("′", "").Split(' ');
                int gap = two.Length == 2 && two[0].Contains('+') == two[1].Contains('+') ? (Order(two[1]) - Order(two[0])) / (two[0].Contains('+') ? 1 : 100) : 0;
                Add("멀티골", detail, gap is > 0 and <= 10 ? gap + "분 만에 2골" : null);
            }
            if (career == 1 && goals == 1) Add("구단 첫 골", club);
            if (streak && run < 5) Add(run + "경기 연속 골", "오늘 첫 골", "");
            // A short graph may cover team fixtures instead of appearances.
            // Droughts, appearance records and rank changes require the web proof.
            string shotType = official && strikes.Count > 0 ? Shot(strikes[^1].type) : "";
            if (!stale && (source?.Kind == "프리킥" || shotType == "프리킥"))
                Add("프리킥 골", goalTime, "");

            // A side-only goal keeps an empty centre word. Count the exact directed
            // assist pair, not the same two names in either direction.
            string combo = pair == 2 ? Last(who) + " ← " + astLabel + " 오늘 두 번째" : "";
            if (assists == 2) Add("멀티 도움", combo == "" ? astLabel + " · 오늘 2도움" : combo, "", true,
                combo == "" ? "멀티 도움" : "멀티 도움 · " + combo);
            void Points(int n, int b, string person, bool assist)
            {
                if (n <= 0 || b <= 0) return;
                string label = "오늘 " + n + "골 " + b + "도움";
                Add(label, person, "", assist, person + " · " + label);
            }
            Points(goals, scorerAssists, Last(who), false);
            Points(helperGoals, assists, astLabel, true);
            if (combo != "" && assists != 2) Add("같은 콤비", combo, "", true, combo);
            if (ours >= 5) Add("우리 팀 " + ours + "골째", result, "");
            return picked;
        }
    }

    // An appearance is one column. Null is unobserved, distinct from a real zero.
    internal sealed record FjEasyMatch
    {
        public int? G { get; init; }
        public int? Sh { get; init; }
        public double? Xg { get; init; }
        public double? R { get; init; }
    }

    internal sealed record FjEasyRace
    {
        public string Left { get; init; }
        public string Right { get; init; }
        public double Pct { get; init; }
    }

    internal sealed record FjEasy
    {
        public string Name { get; init; }
        public string Number { get; init; }
        public string How { get; init; }
        public string[] Tags { get; init; }
        public string Ribbon { get; init; }
        public string Record { get; init; }
        public FjTile[] Tiles { get; init; }
        public FjEasyMatch[] Matches { get; init; }
        public FjEasyRace Race { get; init; }

        private static string Last(string name) => name[(name.LastIndexOf(' ') + 1)..];
        private static string Fmt(double n, string format = "0.00") => n.ToString(format, CultureInfo.InvariantCulture);

        // Old graph arrays can skip *different* appearances. Never zip a short
        // list of ratings onto the last few xG entries by offset.
        private static FjEasyMatch[] History(FjCard card, FjData source, int? today)
        {
            var g = card.Graphs;
            var now = source?.Tdy;
            int? shots = g?.Shots ?? now?.Sh;
            double? xg = g?.Xg ?? now?.Xg, rating = g?.Rate ?? now?.R;
            var result = new List<FjEasyMatch>(5);
            if (g?.Games is { Count: >= 2 and <= 5 } games && games[^1].G == today)
            {
                bool aligned = games.Count == 5 && g.Ratings?.Length == 5 && g.Ratings[^1] == rating;
                for (int i = 0; i < games.Count - 1; ++i)
                    result.Add(new FjEasyMatch { G = games[i].G, Xg = games[i].Xg, R = aligned ? g.Ratings[i] : null });
                xg ??= games[^1].Xg;
            }
            else
            {
                bool includesToday = card.V == 2 && card.Form?.Length > 0;
                var form = includesToday ? card.Form : source?.Form;
                int past = (form?.Length ?? 0) - (includesToday ? 1 : 0);
                for (int i = Math.Max(0, past - 4); i < past; ++i)
                    result.Add(new FjEasyMatch { G = form[i] is >= 0 and <= 200 ? form[i] : null });
            }
            result.Add(new FjEasyMatch {
                G = today, Sh = shots is >= 0 and <= 200 && !(shots < today) ? shots : null,
                Xg = xg is >= 0 and <= 200 ? xg : null,
                R = rating is > 0 and <= 10 ? rating : null
            });
            return result.ToArray();
        }

        private static string TodayLine(FjEasyMatch last)
        {
            var facts = new List<string>(3);
            // late-figures-v1: FM fills shots and xG some seconds after the goal; a scorer never has 0 of either.
            if (last.Sh > 0 && !(last.Sh < last.G)) facts.Add("슈팅 " + last.Sh);
            if (last.Xg > 0) facts.Add("xG " + Fmt(last.Xg.Value));
            if (last.R.HasValue) facts.Add("평점 " + Fmt(last.R.Value, "0.0"));
            return string.Join(" · ", facts);
        }

        private static string RibbonText(FjMoment moment, int? today)
        {
            if (moment == null || moment.G < 2 || moment.G != today) return "";
            string times = moment.GoalTimes;
            if (string.IsNullOrEmpty(times))
            {
                // Older SM2 (including preview) keeps all minutes after a pipe.
                string part = (moment.Detail ?? "").Split('|')[^1].Trim();
                if (Regex.IsMatch(part, @"^[0-9]{1,3}(?:\+[0-9]{1,2})?′(?: [0-9]{1,3}(?:\+[0-9]{1,2})?′)*$") &&
                    part.Split(' ').Length == today) times = part;
            }
            string word = moment.G switch { 2 => "멀티골", 3 => "해트트릭", 4 => "포트트릭", _ => "다득점" };
            return new string('⚽', Math.Min(4, moment.G)) + " " + word +
                (string.IsNullOrEmpty(times) ? "" : " · 오늘 " + times);
        }

        private static string GoalLine(FjCard card, FjData source, string name, string minute, string shot)
        {
            string how = ((minute.Length > 0 ? minute + "′ " : "") + shot).TrimEnd();
            string ast = (card.Ast?.Name ?? (source?.Card == null ? source?.Ast : null))?.Trim();
            if (FjMoments.Known(ast) && !ast.Equals(name, StringComparison.OrdinalIgnoreCase) &&
                ast != card.Score.Home && ast != card.Score.Away) how += (how == "" ? "" : " · ") + "도움 " + Last(ast);
            return how;
        }

        // The web projection normally supplies the exact same strings to both
        // renderers. This fallback runs once at bind for a native/legacy snapshot
        // or a live-corrected goal. No re-reading a player, board or fixture.
        internal static FjEasy ForGoal(FjCard card, FjData source, FjMoment moment, int? today,
            string scorer, string number = null, string kind = null)
        {
            if (card.Easy is { } easy && (!today.HasValue || easy.Matches[^1].G == today))
            {
                // A confirmed penalty or shirt can reach the native snapshot first.
                // Preserve the publisher's verified assist (including its removal).
                if (easy.Number == "" && Regex.IsMatch(number ?? "", @"^[1-9][0-9]{0,2}$"))
                    easy = easy with { Number = number };
                string missing = FjMoments.Shot(source?.Kind ?? kind);
                if (missing != "" && Regex.IsMatch(easy.How, @"^(?:[0-9]+(?:\+[0-9]+)?′)?(?: · )?(?:도움 .*)?$"))
                {
                    int i = easy.How.IndexOf("도움 ", StringComparison.Ordinal);
                    string prefix = i < 0 ? easy.How : easy.How[..i].TrimEnd(' ', '·');
                    easy = easy with { How = (prefix + " " + missing).TrimStart() + (i < 0 ? "" : " · " + easy.How[i..]) };
                }
                return easy;
            }
            var score = card.Score;
            int ours = score.Side == "h" ? score.Hs : score.As, theirs = score.Side == "h" ? score.As : score.Hs;
            today ??= moment?.G ?? (ours == 1 ? 1 : (int?)null);
            bool stale = source?.Tdy?.G is int sent && sent != today;
            int? season = card.Wm ?? source?.Sea?.G, apps = source?.Sea?.Apps;
            if (season <= 0 || season < today) season = null;
            if (!apps.HasValue)
            {
                var played = Regex.Match(card.Tiles?.Find(t => t.Label == "이번 시즌 전체")?.Sub ?? "", @"^([0-9]+)경기");
                if (int.TryParse(played.Groups[1].Value, out int n) && n > 0) apps = n;
            }
            string name = (scorer ?? "").Trim();
            if (!FjMoments.Known(name)) name = (card.Who.First + " " + card.Who.Last).Trim();
            if (!FjMoments.Known(name)) name = "득점자";
            string minute = FjMoments.Minute(score.Min);
            if (minute == "") minute = FjMoments.Minute(moment?.Minute);
            if (minute == "" && source?.T is > 0 and <= 180) minute = source.T.ToString(CultureInfo.InvariantCulture);
            string shot = FjMoments.Shot(source?.Kind ?? kind);
            if (shot == "") shot = FjMoments.Shot(card.Polish?.Detail?.Split('·')[0]);

            var matches = History(card, source, today);
            var tags = new List<string>(2);
            string context = moment?.Label + " " + moment?.Side + " " + moment?.Detail;
            bool reversal = context.Contains("역전") || card.Tags?.Exists(t => t.T == "역전골") == true;
            string situation = ours == 1 && theirs == 0 ? "선제골" : ours > 0 && ours == theirs ? "동점골" :
                ours == theirs + 1 ? (reversal ? "역전골" : "앞서가는 골") : ours > theirs ? "추가골" : "추격골";
            tags.Add(situation);

            var team = !stale ? card.Tiles?.Find(t => t.Label == "팀 득점 순위") : null;
            string rank = Regex.IsMatch(team?.Value ?? "", @"^(공동 )?[1-9][0-9]{0,2}위$") ? team.Value : "—";
            static bool Rival(FjTopRow r) => r != null && !r.Me && r.Pos > 0 && r.V > 0 && FjMoments.Known(r.N);
            var runner = team?.Top == null ? null : Array.Find(team.Top, r => Rival(r) && r.Pos == 2) ?? Array.Find(team.Top, Rival);
            var mine = !stale ? card.Rank?.LeagueScorer(score.Comp, overview: true) : null;
            if (mine?.V > season) mine = null;
            var first = mine == null ? null : card.Rank.G[0];
            int pos = FjRank.PositionOf(mine);
            string place = pos > 0 ? (mine.Rk[0] == '=' ? "공동 " : "") + pos + "위" : "—";
            string hat = moment?.G != today ? null : today switch {
                3 => moment?.Word == "HAT-TRICK" ? moment.Label : "해트트릭",
                4 => "포트트릭", >= 5 => "다득점", _ => null
            };
            int? career = !stale && source?.Tdy?.G == today ? source?.Car?.G : null;
            int? run = stale ? null : source?.Streak;
            // The ribbon already names a plain multi-goal word; the record line then tells the next fact.
            if (hat is "해트트릭" or "포트트릭" or "다득점" && !string.IsNullOrEmpty(RibbonText(moment, today))) hat = null;
            string record = hat ?? (context.Contains("극장골") ? "극장골" : reversal ? "역전골" :
                season is 10 or 15 or 20 or 30 ? "시즌 " + season + "호 골" :
                career is 50 or 100 && !(career < season) ? "구단 통산 " + career + "골" :
                context.Contains("득점 단독 1위") ? "리그 득점 단독 1위" :
                context.Contains("득점 공동 1위") ? "리그 득점 공동 1위" :
                run >= 2 && run <= (career ?? season) ? run + "경기 연속골" :
                season == 1 ? "시즌 첫 골" : today == 1 && source?.VsOpp == 0 ? "이 팀 상대 첫 골" :
                mine?.Up > 0 ? "리그 득점 " + place + "로 ▲" :
                season.HasValue ? "시즌 " + season + "호 골" : situation);
            if (card.Form is { Length: >= 3 and <= 5 } recent &&
                !record.Contains("연속골") && Array.TrueForAll(recent, n => n is >= 0 and <= 200))
            {
                int goals = 0, count = Math.Min(4, recent.Length);
                for (int i = recent.Length - count; i < recent.Length; ++i) goals += recent[i];
                if (goals > today && goals != season) tags.Add(count + "경기 " + goals + "골");
            }
            string avg = apps > 0 && season > 0 ? Fmt((double)season.Value / apps.Value) : "";
            bool rate = avg != "" && record == "시즌 " + season + "호 골";
            if (avg == "" && season.HasValue && record == "시즌 " + season + "호 골")
                record = season is 10 or 15 or 20 or 30 ? "시즌 득점 이정표 달성" : "시즌 득점 추가";
            if (season is not (10 or 15 or 20 or 30) && record == "시즌 " + season + "호 골" && (rank is "1위" or "공동 1위"))
                record += rank == "1위" ? " · 팀 득점 선두" : " · 팀 득점 공동 선두";
            string sub = apps > 0 ? apps + "경기" + (rate ? " 출전" : avg == "" ? "" : " · 경기당 " + avg) : "";
            var race = first == null || mine.Lb == 1 || !FjMoments.Known(first.N) ? null : new FjEasyRace {
                Left = (season == mine.V ? "시즌 " : "리그 ") + mine.V + "골",
                Right = "득점왕 " + (first.Rk == "=1" ? "공동 " : "") + "1위 " + Last(first.N.Trim()) + " " + first.V + "골",
                Pct = (double)mine.V / first.V
            };
            int gap = mine == null ? 0 : first.V - mine.V;
            string gapText = mine?.Lb == 1 ? "경기 전 순위" : gap > 0 ? "1위와 " + gap + "골 차" :
                mine != null && card.Rank.G.Count > 1 && card.Rank.G[1].V < mine.V ? "2위와 " + (mine.V - card.Rank.G[1].V) + "골 차" : "";
            FjTile third;
            // sce-third-v1 (PC 36bfab88): outside the league top board there is no rank → today's line, never an empty '—'.
            if (today >= 2 || (place == "—" && today >= 1)) third = new FjTile { Label = "오늘", Value = today + "골", Sub = TodayLine(matches[^1]) };
            else if (race != null && record.StartsWith("리그 득점 ", StringComparison.Ordinal))
                third = new FjTile { Label = gap > 0 ? "득점왕까지" : "리그 골", Value = gap > 0 ? gap + "골 차" : mine.V + "골",
                    Sub = gap > 0 ? race.Right["득점왕 ".Length..] : gapText };
            else third = new FjTile { Label = "리그 득점", Value = place, Sub = gapText };
            var tiles = new[] {
                new FjTile { Label = rate ? "시즌 경기당 골" : "시즌 골", Value = rate ? avg : season?.ToString() ?? "—", Sub = sub },
                new FjTile { Label = "팀 득점", Value = rank, Sub = runner == null ? "" : runner.V == season ? Last(runner.N.Trim()) + " · 동률" :
                    runner.Pos + "위 " + Last(runner.N.Trim()) + " " + runner.V + "골" },
                third
            };
            return new FjEasy {
                Name = name, Number = Regex.IsMatch(number ?? "", @"^[1-9][0-9]{0,2}$") ? number : "",
                How = GoalLine(card, source, name, minute, shot), Tags = tags.ToArray(), Ribbon = RibbonText(moment, today),
                Record = record, Tiles = tiles, Matches = matches, Race = race
            };
        }
    }

    // Optional R7 v2 presentation. The same goalModel supplies both surfaces.
    internal sealed class FjPolish
    {
        [JsonPropertyName("title")] public string Title { get; init; }
        [JsonPropertyName("detail")] public string Detail { get; init; }
        [JsonPropertyName("formLead")] public string FormLead { get; init; }
        [JsonPropertyName("formGold")] public string FormGold { get; init; }
        [JsonPropertyName("formTail")] public string FormTail { get; init; }
        [JsonPropertyName("fact")] public FjFact Fact { get; init; }
    }

    // Replaces the graph row. Missing numbers stay null, including missing xG.
    internal sealed class FjFact
    {
        [JsonPropertyName("title")] public string Title { get; init; }
        [JsonPropertyName("sub")] public string Sub { get; init; }
        [JsonPropertyName("label")] public string Label { get; init; }
        [JsonPropertyName("value")] public string Value { get; init; }
        [JsonPropertyName("xg")] public string Xg { get; init; }
        [JsonPropertyName("shots")] public string Shots { get; init; }
    }

    internal sealed record FjGraphs   // fj-late-v1: a record so the scorer card can copy it with one fixed number (with { … })
    {
        // Ratings are independent of xG availability. A short sample uses today's measured chips.
        [JsonIgnore] public bool HasRatings => Ratings?.Length is >= 3 and <= 5;
        [JsonIgnore] public bool HasFacts => Shots.HasValue || OnTarget.HasValue || Xg.HasValue || Touches.HasValue || Passes > 0 || KeyPasses.HasValue || Rate is > 0 and <= 10;
        [JsonIgnore] public bool HasHistory => Season?.Length >= 3 || Games?.Count >= 3 || HasRatings;

        [JsonPropertyName("partial")] public bool Partial { get; init; }
        // Cumulative goals, aligned by fixture. The comparison is optional.
        [JsonPropertyName("season")] public int[] Season { get; init; }
        [JsonPropertyName("leader")] public int[] Leader { get; init; }
        [JsonPropertyName("leaderName")] public string LeaderName { get; init; }
        [JsonPropertyName("games")] public List<FjGame> Games { get; init; }
        // Real ratings only, oldest to newest within the last five appearances.
        [JsonPropertyName("ratings")] public double[] Ratings { get; init; }
        // Today's observed totals. The current feed has no individual shot positions.
        [JsonPropertyName("shots")] public int? Shots { get; init; }
        [JsonPropertyName("onTarget")] public int? OnTarget { get; init; }
        [JsonPropertyName("touches")] public int? Touches { get; init; }
        // today-plus-v1 / five-equal-v1 (jacob 12-15 22:32–22:52): pass accuracy, key passes, today's rating
        [JsonPropertyName("passes")] public int? Passes { get; init; }
        [JsonPropertyName("passesOk")] public int? PassesOk { get; init; }
        [JsonPropertyName("keyPasses")] public int? KeyPasses { get; init; }
        [JsonPropertyName("rate")] public double? Rate { get; init; }
        [JsonPropertyName("goals")] public int? Goals { get; init; }
        [JsonPropertyName("xg")] public double? Xg { get; init; }
    }

    internal sealed class FjGame
    {
        [JsonPropertyName("opp")] public string Opp { get; init; }
        // Missing is invalid, never silently converted to zero.
        [JsonPropertyName("xg")] public double Xg { get; init; } = -1;
        [JsonPropertyName("g")] public int G { get; init; } = -1;
    }

    internal sealed class FjScore { [JsonPropertyName("home")] public string Home { get; init; } [JsonPropertyName("away")] public string Away { get; init; } [JsonPropertyName("hs")] public int Hs { get; init; } = -1; [JsonPropertyName("as")] public int As { get; init; } = -1; [JsonPropertyName("min")] public string Min { get; init; } [JsonPropertyName("side")] public string Side { get; init; } [JsonPropertyName("comp")] public string Comp { get; init; } }
    internal sealed class FjWho { [JsonPropertyName("first")] public string First { get; init; } [JsonPropertyName("last")] public string Last { get; init; } [JsonPropertyName("faceKey")] public string FaceKey { get; init; } [JsonPropertyName("pick")] public bool Pick { get; init; } }
    internal sealed class FjTag { [JsonPropertyName("t")] public string T { get; init; } [JsonPropertyName("b")] public bool B { get; init; } }
    internal sealed class FjTile { [JsonPropertyName("label")] public string Label { get; init; } [JsonPropertyName("value")] public string Value { get; init; } [JsonPropertyName("unit")] public string Unit { get; init; } [JsonPropertyName("sub")] public string Sub { get; init; } [JsonPropertyName("hl")] public bool Hl { get; init; } [JsonPropertyName("top")] public FjTopRow[] Top { get; init; } }
    // top4-v1: team scoring TOP 4 (jacob 12-18 picked C).
    internal sealed class FjTopRow { [JsonPropertyName("n")] public string N { get; init; } [JsonPropertyName("v")] public int? V { get; init; } [JsonPropertyName("me")] public bool Me { get; init; } [JsonPropertyName("pos")] public int? Pos { get; init; } }
    internal sealed class FjRace { [JsonPropertyName("title")] public string Title { get; init; } [JsonPropertyName("rows")] public List<FjRaceRow> Rows { get; init; } }
    internal sealed class FjRaceRow { [JsonPropertyName("rk")] public string Rk { get; init; } [JsonPropertyName("n")] public string N { get; init; } [JsonPropertyName("v")] public int V { get; init; } [JsonPropertyName("pct")] public double Pct { get; init; } [JsonPropertyName("me")] public bool Me { get; init; } }
    /// <summary>A text run: B = big bold number, Y = yellow, Up = green.</summary>
    internal sealed class FjSeg { [JsonPropertyName("t")] public string T { get; init; } [JsonPropertyName("b")] public int B { get; init; } [JsonPropertyName("y")] public int Y { get; init; } [JsonPropertyName("up")] public int Up { get; init; } }
    internal sealed class FjAst { [JsonPropertyName("name")] public string Name { get; init; } [JsonPropertyName("today")] public string Today { get; init; } [JsonPropertyName("line")] public List<FjSeg> Line { get; init; } [JsonPropertyName("season")] public int? Season { get; init; } }
    internal sealed class FjMs { [JsonPropertyName("hit")] public bool Hit { get; init; } [JsonPropertyName("label")] public string Label { get; init; } [JsonPropertyName("t")] public string T { get; init; } [JsonPropertyName("n")] public int? N { get; init; } [JsonPropertyName("pct")] public double Pct { get; init; } }
    internal sealed class FjFoot { [JsonPropertyName("ms")] public FjMs Ms { get; init; } [JsonPropertyName("today")] public List<List<FjSeg>> Today { get; init; } }
    internal sealed class FjCupFact
    {
        [JsonPropertyName("label")] public string Label { get; init; }
        [JsonPropertyName("value")] public string Value { get; init; }
    }

    internal sealed class FjRank
    {
        [JsonPropertyName("n")] public int N { get; init; }
        [JsonPropertyName("g")] public List<FjRankRow> G { get; init; }
        [JsonPropertyName("a")] public List<FjRankRow> A { get; set; }
        internal FjRank WithoutAssists() { var copy = (FjRank)MemberwiseClone(); copy.A = null; return copy; }
        [JsonPropertyName("league")] public string League { get; init; }
        [JsonPropertyName("cup")] public bool Cup { get; init; }

        [JsonPropertyName("competition")] public string Competition { get; init; }
        [JsonPropertyName("facts")] public List<FjCupFact> Facts { get; init; }

        // Compare whole names, never prefixes. In particular EFL Cup and FA Cup are distinct.
        internal static string CompetitionKey(string name)
        {
            string key = string.Concat((name ?? "").Split((char[])null, System.StringSplitOptions.RemoveEmptyEntries)).ToUpperInvariant();
            if (key.StartsWith("UEFA", System.StringComparison.Ordinal)) key = key[4..];
            return key switch {
                "EFLCUP" or "EFL컵" or "CARABAOCUP" or "카라바오컵" => "EFL컵",
                "FACUP" or "FA컵" => "FA컵",
                "CHAMPIONSHIP" or "EFLCHAMPIONSHIP" or "SKYBETCHAMPIONSHIP" or
                "잉글랜드챔피언십" or "챔피언쉽" or "잉글랜드챔피언쉽" or "EFL챔피언십" or
                "스카이벳챔피언십" or "스카이벳챔피언쉽" => "챔피언십",
                "PREMIERLEAGUE" or "ENGLISHPREMIERLEAGUE" or "프리미어리그" or "잉글랜드프리미어리그" => "EPL",
                "EFLLEAGUEONE" or "LEAGUEONE" or "SKYBETLEAGUEONE" or "EFL리그원" => "리그원",
                "EFLLEAGUETWO" or "LEAGUETWO" or "SKYBETLEAGUETWO" or "EFL리그투" => "리그투",
                _ => key
            };
        }

        internal static string ShortCompetition(string name)
        {
            string key = CompetitionKey(name);
            if (key == "") return null;
            if (key is "챔피언십" or "EPL") return key;
            if (key is "리그원" or "리그투") return "리그 " + key[^1];
            name = name.Trim();
            if (name.StartsWith("UEFA", System.StringComparison.OrdinalIgnoreCase)) name = name[4..].TrimStart();
            return name.Length > 14 ? name[..13] + "…" : name;
        }

        // Older senders marked their *league* table Cup=true during cups. Require the new
        // scope field and a matching score tab before any such rows can be displayed.
        public bool MatchesCompetition(string matchComp) => Cup && !string.IsNullOrWhiteSpace(Competition) &&
            CompetitionKey(Competition) == CompetitionKey(matchComp) && CompetitionKey(Competition) != CompetitionKey(League);

        public bool HasCupBoard(string matchComp) => G?.Count > 0 && MatchesCompetition(matchComp);

        public bool IsCup(string matchComp)
        {
            if (Cup) return true;
            string key = CompetitionKey(matchComp);
            if (key is "" or "리그" or "경기" or "LEAGUE") return false;
            return IsCupKey(key) || (!string.IsNullOrWhiteSpace(League) && key != CompetitionKey(League));
        }

        internal static bool IsCupKey(string key) =>
                key.Contains("컵") || key.Contains("CUP") || key.Contains("TROPHY") || key.Contains("트로피") ||
                key.Contains("CHAMPIONSLEAGUE") || key.Contains("챔피언스") || key.Contains("EUROPA") ||
                key.Contains("유로파") || key.Contains("컨퍼런스") || key.Contains("CONFERENCELEAGUE") ||
                key.Contains("실드") || key.Contains("쉴드") || key.Contains("SHIELD") || key.Contains("플레이오프") || key.Contains("PLAYOFF") ||
                key.Contains("PLAY-OFF") || key.Contains("FRIENDLY") || key.Contains("친선");

        // This is the league snapshot, never the team leader or an unranked season substitute.
        // A dash row can carry an entirely different total. Do not use it for a gap.
        internal static int PositionOf(FjRankRow row)
        {
            string r = row?.Rk;
            if (string.IsNullOrEmpty(r)) return 0;
            if (r[0] == '=') r = r[1..];
            // lrank-v1b (Fable c44 FIX-1): a whole-league place (lb, from league-base.json) can be past 30
            int max = row.Lb == 1 ? 999 : 30;
            return r.Length is > 0 and <= 3 && r[0] != '0' &&
                int.TryParse(r, System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out int n)
                && n >= 1 && n <= max ? n : 0;
        }

        internal FjRankRow LeagueScorer(string comp) => LeagueScorer(comp, overview: false);
        internal FjRankRow LeagueScorer(string comp, bool overview)
        {
            if (G == null || G.Count == 0 || IsCup(comp) || CompetitionKey(comp) is "" or "경기" ||
                (!string.IsNullOrWhiteSpace(Competition) && CompetitionKey(Competition) != CompetitionKey(comp))) return null;
            FjRankRow mine = null;
            foreach (var row in G)
            {
                if (row?.Me != true) continue;
                if (mine != null || row.V <= 0 || (!overview && (row.Lb == 1 || row.V < 3)) ||
                    string.IsNullOrWhiteSpace(row.N) || PositionOf(row) == 0) return null;
                mine = row;
            }
            var first = G[0];
            if (mine == null || PositionOf(first) != 1 || string.IsNullOrWhiteSpace(first.N) ||
                first.V < mine.V || (first.V == mine.V) != (PositionOf(mine) == 1)) return null;
            return mine;
        }

        // Exact aliases only. Unknown names may fit as-is, but never invent a code from a prefix.
        public static string ClubCode(string team)
        {
            var name = (team ?? "").Trim();
            var key = name.ToUpperInvariant().Replace(" ", "").Replace(".", "");
            if (key.Length == 3 && key[0] is >= 'A' and <= 'Z' && key[1] is >= 'A' and <= 'Z' &&
                key[2] is >= 'A' and <= 'Z') return key;
            if (key.EndsWith("FC", System.StringComparison.Ordinal)) key = key[..^2];
            if (key.EndsWith("앨비언", System.StringComparison.Ordinal) || key.EndsWith("알비온", System.StringComparison.Ordinal))
                key = key[..^3];
            return key switch {
                "BIR" or "WBA" or "QPR" => key,
                "BIRMINGHAM" or "BIRMINGHAMCITY" or "버밍엄" or "버밍엄시티" or "버밍햄" or "버밍햄시티" => "BIR",
                "WESTBROM" or "WESTBROMWICH" or "WESTBROMWICHALBION" or
                    "웨스트브롬" or "웨스트브롬위치" or "웨스트브로미치" => "WBA",
                "QUEENSPARKRANGERS" or "퀸즈파크레인저스" or "퀸스파크레인저스" => "QPR",
                _ => name.Length <= 4 ? name : ""
            };
        }
    }
    internal sealed class FjRankRow { [JsonPropertyName("rk")] public string Rk { get; init; } [JsonPropertyName("n")] public string N { get; init; } [JsonPropertyName("team")] public string Team { get; init; } [JsonPropertyName("v")] public int V { get; init; } = -1; [JsonPropertyName("me")] public bool Me { get; init; } [JsonPropertyName("as")] public bool As { get; init; } [JsonPropertyName("up")] public int Up { get; init; } [JsonPropertyName("lb")] public int Lb { get; init; } }

    // race1: projection for the scorer card only. Keep the serialized R7 model unchanged.
    internal sealed record FjLeagueLine(string Rank, string Name, string Team, int Value, int Gap,
        bool Focus, bool Skipped, bool PlusOne, int Up);

    // Only an event-aware publisher may provide this pair. Scope identifies the
    // career, season, club and league, ending in |G or |A. Incident identifies the exact goal.
    // The periodic Play/Stats feed has no such receipt and passes no proof.
    internal sealed record FjLeagueProof(string BeforeScope, string AfterScope, string Incident,
        string AppliedIncident, IReadOnlyList<FjRankRow> Before);

    internal sealed class FjLeagueRace
    {
        public FjLeagueLine[] G { get; }
        public FjLeagueLine[] A { get; }

        private FjLeagueRace(FjLeagueLine[] goals, FjLeagueLine[] assists)
        {
            G = goals;
            A = assists;
        }

        internal static bool IsLeague(FjRank rank, string competition, string division)
        {
            if (rank == null || rank.N is < 1 or > 30 || rank.IsCup(competition)) return false;
            string key = FjRank.CompetitionKey(competition);
            return key is not ("" or "리그" or "경기" or "LEAGUE") &&
                key == FjRank.CompetitionKey(division) &&
                (string.IsNullOrWhiteSpace(rank.Competition) || key == FjRank.CompetitionKey(rank.Competition));
        }

        internal static FjLeagueRace Pick(IReadOnlyList<FjRankRow> goals, IReadOnlyList<FjRankRow> assists,
            bool league, int played, FjLeagueProof goalProof = null, FjLeagueProof assistProof = null)
        {
            if (!league || played <= 2) return null;
            var g = Rows(goals, false, goalProof);
            var a = Rows(assists, true, assistProof);
            return g.Length == 0 && a.Length == 0 ? null : new FjLeagueRace(g, a);
        }

        // Validate the original sequence, never rerank a filtered list. A joint
        // fifth remains =5 even if the next tied row is outside the visible five.
        private static int Inspect(IReadOnlyList<FjRankRow> board, bool assist, out int focus)
        {
            focus = -1;
            if (board == null || board.Count is < 2 or > 30) return 0;
            int positive = 0, place = 0;
            for (int i = 0; i < board.Count; ++i)
            {
                var r = board[i];
                if (r == null || r.Lb != 0 || r.V < 0 || string.IsNullOrWhiteSpace(r.N) ||
                    r.N is "-" or "–" or "—" or "?" or "？" || i > 0 && r.V > board[i - 1].V) return 0;
                if (r.V == 0) continue;
                ++positive;
                if (i == 0 || r.V != board[i - 1].V) place = i + 1;
                bool tied = place != i + 1 || i + 1 < board.Count && board[i + 1]?.V == r.V;
                if (FjRank.PositionOf(r) != place || (r.Rk[0] == '=') != tied) return 0;
                if (assist ? r.As : r.Me) focus = focus == -1 ? i : -2;
            }
            if (focus >= 0)
            {
                var marked = board[focus];
                for (int i = 0; i < board.Count; ++i)
                    if (i != focus && string.Equals(marked.N.Trim(), board[i].N.Trim(), System.StringComparison.OrdinalIgnoreCase)
                        && Code(marked) == Code(board[i])) { focus = -2; break; }
            }
            return positive;
        }

        private static string Code(FjRankRow row)
        {
            var code = FjRank.ClubCode(row.Team);
            if (code.Length == 0) return "—";
            // race-fix-v1: a club name with a space ('레이턴 오리엔트') is still a club, not '—'.
            foreach (char c in code) if (!char.IsLetterOrDigit(c) && c != ' ') return "—";
            return code;
        }

        private static bool SamePlayer(FjRankRow a, FjRankRow b)
        {
            if (a == null || b == null || ReferenceEquals(a, b) || Code(a) == "—" || Code(a) != Code(b) || System.Math.Abs(a.V - b.V) > 1) return false;
            static (string first, string last) Split(string n)
            {
                n = n.Trim();
                int cut = n.Length > 2 && n[1] == '.' && n[2] != ' ' ? 1 : n.LastIndexOf(' ');
                return cut < 0 ? ("", n) : (n[..cut].TrimEnd('.').Trim(), n[(cut + 1)..].Trim());
            }
            var x = Split(a.N); var y = Split(b.N);
            if (!string.Equals(x.last, y.last, System.StringComparison.OrdinalIgnoreCase)) return false;
            return x.first.Length == 0 || y.first.Length == 0 ||
                char.ToUpperInvariant(x.first[0]) == char.ToUpperInvariant(y.first[0]);
        }

        private static bool Verified(FjLeagueProof proof, FjRankRow now, bool assist, out int up)
        {
            up = 0;
            if (proof == null || string.IsNullOrWhiteSpace(proof.BeforeScope) || proof.BeforeScope != proof.AfterScope ||
                !proof.AfterScope.EndsWith(assist ? "|A" : "|G", System.StringComparison.Ordinal) ||
                string.IsNullOrWhiteSpace(proof.Incident) || proof.Incident != proof.AppliedIncident ||
                Inspect(proof.Before, assist, out int previous) < 2 || previous < 0) return false;
            var then = proof.Before[previous];
            if (now.N != then.N || Code(now) == "—" || Code(now) != Code(then) || now.V - then.V != 1) return false;
            up = System.Math.Max(0, FjRank.PositionOf(then) - FjRank.PositionOf(now));
            return true;
        }

        private static FjLeagueLine[] Rows(IReadOnlyList<FjRankRow> board, bool assist, FjLeagueProof proof)
        {
            int positive = Inspect(board, assist, out int focus);
            if (positive < 2) return System.Array.Empty<FjLeagueLine>();
            // race-fix-v1 (jacob 12-19 LEY v SWA: our Gilbert listed twice, '=4 G.' and '… =4 A. G.'):
            // a second row for the focus player (same club, same surname, initials agree) is left out.
            var pick = new System.Collections.Generic.List<int>(6);
            for (int i = 0; i < positive && pick.Count < 5; ++i)
                if (i == focus || focus < 0 || !SamePlayer(board[focus], board[i])) pick.Add(i);
            if (focus >= 0 && !pick.Contains(focus)) pick.Add(focus);
            var lines = new FjLeagueLine[pick.Count];
            int prev = -1;
            for (int i = 0; i < lines.Length; ++i)
            {
                int source = pick[i];
                var r = board[source];
                bool mine = source == focus;
                int up = 0;
                bool plus = mine && Verified(proof, r, assist, out up);
                bool jump = false;
                for (int j = prev + 1; j < source; ++j)
                    if (focus < 0 || !SamePlayer(board[focus], board[j])) { jump = true; break; }
                lines[i] = new FjLeagueLine(r.Rk, r.N.Trim(), Code(r), r.V, board[0].V - r.V,
                    mine, jump, plus, up);
                prev = source;
            }
            return lines;
        }
    }
}
