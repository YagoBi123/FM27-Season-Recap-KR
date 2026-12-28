using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    // scene-lang-v1 (jacob 12-23 "goal에나오는부분 다 영어로 바꿀수있는 설정"): the English words of the goal, win, title, MOM and save scenes.
    // The app decides everything on its Korean labels; only what a scene shows goes through here. Names of clubs, players and cups stay as FM
    // writes them. System only: scenes are prepared on workers.
    internal static class SceneWords
    {
        /// <summary>infm-config: pieces.goal.lang = "en" | "ko" (default).</summary>
        internal static bool English => InFmCfg.GetStr("goal", "lang", "ko") == "en";

        private static readonly Dictionary<string, string> Words = new()
        {
            ["GOAL!"] = "GOAL!", ["실점"] = "CONCEDED", ["득점 취소"] = "NO GOAL", ["골 취소"] = "NO GOAL", ["정정"] = "OFF", ["골 인정"] = "GOAL STANDS", ["VAR 확인 중"] = "VAR CHECK", ["판정을 기다려요"] = "Waiting for the call", ["골 도착"] = "GOAL IN", ["득점"] = "GOAL", ["기록 정정"] = "CORRECTED",
            ["경기 기록 정정"] = "MATCH RECORD CORRECTED", ["자책골"] = "OWN GOAL", ["페널티"] = "PEN", ["지금까지 1위"] = "LEADER SO FAR",
            ["포트트릭"] = "4 GOALS", ["도움 해트트릭"] = "3 ASSISTS", ["극장골"] = "LATE DRAMA", ["역전골"] = "COMEBACK", ["멀티골"] = "BRACE",
            ["구단 첫 골"] = "FIRST GOAL", ["구단 기록"] = "CLUB RECORD", ["개인 최다골"] = "NEW BEST", ["프리킥 골"] = "FREE-KICK GOAL",
            ["득점 단독 1위"] = "TOP SCORER", ["득점 공동 1위"] = "JOINT TOP", ["도움 단독 1위"] = "TOP ASSIST", ["도움 공동 1위"] = "JOINT TOP",
            ["멀티 도움"] = "2 ASSISTS", ["같은 콤비"] = "SAME PAIR AGAIN", ["구단 최다골 타이"] = "CLUB RECORD EQUALLED", ["구단 최다골 경신"] = "CLUB RECORD BROKEN",
            ["선제골"] = "OPENER", ["동점골"] = "EQUALISER", ["앞서가는 골"] = "AHEAD", ["추가골"] = "ANOTHER ONE", ["추격골"] = "PULLED ONE BACK",
            ["1차전"] = "FIRST LEG", ["연장전"] = "EXTRA TIME", ["승부차기"] = "ON PENALTIES", ["상위 리그"] = "THE NEXT DIVISION",
            ["우승"] = "CHAMPIONS", ["승격"] = "PROMOTED", ["승리"] = "WIN", ["진출"] = "THROUGH", ["선방"] = "SAVE", ["장면 끄기"] = "Turn off",
            ["오늘 최우수 선수"] = "Man of the match", ["골문을 지켰어요"] = "Kept it out", ["페널티를 막았어요"] = "Penalty saved",
            // moment-more-v1
            ["킥오프"] = "KICK-OFF", ["퇴장"] = "RED CARD", ["교체 골"] = "SUPER SUB", ["순위 변동"] = "TABLE", ["이대로 끝나면"] = "As it stands", ["잔류 확정"] = "SAFE", ["1위 등극"] = "TOP SPOT",
            ["승부차기 승리"] = "WON ON PENS", ["다음 라운드 진출"] = "THROUGH", ["역전승"] = "COMEBACK WIN", ["더비 승리"] = "DERBY WIN", ["상위 팀 격파"] = "GIANT KILLING", ["대승"] = "BIG WIN", ["무실점 승리"] = "CLEAN SHEET", ["징크스 탈출"] = "JINX BROKEN", ["원정 승리"] = "AWAY WIN",
            ["리그 경기 기준"] = "League matches", ["기대 득점"] = "xG", ["슈팅"] = "Shots", ["유효 슈팅"] = "On target", ["점유율"] = "Possession", ["골"] = "Goal", ["도움"] = "Assist", ["키패스"] = "Key pass", ["태클"] = "Tackle", ["가로채기"] = "Intercept",
            ["리그 투"] = "League Two", ["리그 원"] = "League One", ["챔피언십"] = "Championship", ["프리미어리그"] = "Premier League", ["K리그1"] = "K League 1", ["분데스리가"] = "Bundesliga"
        };

        private static readonly (Regex Find, Func<Match, string> Say)[] Forms =
        {
            On(@"^(?:.+ )?해트트릭$", _ => "HAT-TRICK"),
            On(@"^오늘 (\d+)골 (\d+)도움$", m => Many(m, 1, "GOAL") + " " + Many(m, 2, "ASSIST")),
            On(@"^오늘 (\d+)골$", m => Many(m, 1, "GOAL")),
            On(@"^오늘 (\d+)도움$", m => Many(m, 1, "ASSIST")),
            On(@"^구단 통산 (\d+)골$", m => "CLUB " + Nth(m)),
            On(@"^시즌 (\d+)호 골$", m => m.Groups[1].Value + " GOALS"),
            On(@"^시즌 (\d+)호 도움$", m => m.Groups[1].Value + " ASSISTS"),
            On(@"^(\d+)경기 연속 골$", m => m.Groups[1].Value + " IN A ROW"),
            On(@"^(\d+)분 만에 2골$", m => "2 IN " + m.Groups[1].Value + " MIN"),
            On(@"^(\d+)경기 만의 골$", m => "FIRST IN " + m.Groups[1].Value + " GAMES"),
            On(@"^이 팀 상대 (\d+)경기 연속 골$", m => m.Groups[1].Value + " IN A ROW AGAINST THEM"),
            On(@"^(\d+)경기 연속 도움$", m => "ASSIST IN " + m.Groups[1].Value + " STRAIGHT GAMES"),
            On(@"^(\d+)경기 연속 공격 포인트$", m => "GOAL OR ASSIST IN " + m.Groups[1].Value + " STRAIGHT GAMES"),
            On(@"^구단 통산 (\d+)위로 ▲$", m => Nth(m) + " IN CLUB HISTORY ▲"),
            On(@"^리그 득점 (\d+)위 ▲(\d+)$", m => Nth(m) + " IN LEAGUE GOALS ▲" + m.Groups[2].Value),
            On(@"^시즌 최다 (\d+)골 차 리드$", m => "BIGGEST LEAD OF THE SEASON: " + m.Groups[1].Value),
            On(@"^우리 팀 (\d+)골째$", m => "OUR " + Nth(m) + " GOAL"),
            On(@"^(.+) 오늘 두 번째$", m => m.Groups[1].Value + ", 2ND TODAY"),
            On(@"^(\S*′) (동점|역전|선제|앞서가는 골) (.+)$", m => m.Groups[1].Value + " " + (m.Groups[2].Value switch { "동점" => "LEVEL", "역전" => "COMEBACK", "선제" => "OPENER", _ => "AHEAD" }) + " " + m.Groups[3].Value),
            On(@"^(.+) \(자책골?\)$", m => m.Groups[1].Value + " (OG)"),
            On(@"^(.+) 득점$", m => m.Groups[1].Value + " SCORE"),
            On(@"^감독 통산 (\d+)승$", m => m.Groups[1].Value + " WINS AS MANAGER"),
            On(@"^홈 무패 (\d+)경기$", m => m.Groups[1].Value + " UNBEATEN AT HOME"),
            On(@"^경기 공은 (.+)에게$", m => "The match ball goes to " + m.Groups[1].Value),
            On(@"^(\d+)경기 만에 이겼어요$", m => "First win in " + m.Groups[1].Value + " meetings"),
            On(@"^(\d+)연승$", m => m.Groups[1].Value + " WINS IN A ROW"),
            On(@"^(\d+)위$", Nth),
            On(@"^(\d+)위에서$", m => "from No. " + m.Groups[1].Value),
            On(@"^(\d+)위 → (\d+)위$", m => "No. " + m.Groups[1].Value + " → No. " + m.Groups[2].Value),
            On(@"^(\d+)위를 (\d+ : \d+)로 이겼어요$", m => "Beat No. " + m.Groups[1].Value + ", " + m.Groups[2].Value),
            On(@"^(\d+ : \d+)에서 (\d+ : \d+)로$", m => "From " + m.Groups[1].Value + " to " + m.Groups[2].Value),
            On(@"^(\d+)명$", m => m.Groups[1].Value + " men"),
            On(@"^(.+) 잔류 확정$", m => "Staying in " + Name(m.Groups[1].Value)),
            On(@"^(.+) 1위 등극$", m => "Top of " + Name(m.Groups[1].Value)),
            // the win, title and MOM scenes
            On(@"^승부차기 (.+)$", m => "PENS " + m.Groups[1].Value),
            On(@"^합계 (.+)$", m => "AGG " + m.Groups[1].Value),
            On(@"^(.+) 승리$", m => m.Groups[1].Value + " WIN"),
            On(@"^(.+) 진출$", m => m.Groups[1].Value + " GO THROUGH"),
            On(@"^(.+), (.+) 승격$", m => m.Groups[1].Value + ", up to " + Name(m.Groups[2].Value)),
            On(@"^(.+) 승격$", m => "Up to " + Name(m.Groups[1].Value)),
            On(@"^(.+), (.+) 우승$", m => m.Groups[1].Value + ", " + Name(m.Groups[2].Value) + " champions"),
            On(@"^(.+) 우승$", m => Name(m.Groups[1].Value) + " champions"),
            On(@"^(\d+)골$", m => Many(m, 1, "goal")),
            On(@"^(\d+)도움$", m => Many(m, 1, "assist")),
            On(@"^선방 (\d+)$", m => Many(m, 1, "save")),
            On(@"^키패스 (\d+)$", m => Many(m, 1, "key pass", "key passes")),
            On(@"^태클 (\d+)$", m => Many(m, 1, "tackle")),
            On(@"^가로채기 (\d+)$", m => Many(m, 1, "interception")),
            On(@"^유효 슈팅 (\d+)$", m => Many(m, 1, "shot on target", "shots on target"))
        };

        private static (Regex, Func<Match, string>) On(string find, Func<Match, string> say) => (new Regex(find, RegexOptions.CultureInvariant), say);
        private static string Many(Match m, int at, string one, string more = null) => m.Groups[at].Value + " " + (m.Groups[at].Value == "1" ? one : more ?? one + (char.IsUpper(one[0]) ? "S" : "s"));
        private static string Name(string division) => division == "상위 리그" ? "the next division" : Words.TryGetValue(division, out var known) ? known : division;
        private static string Nth(Match m)
        {
            int n = int.Parse(m.Groups[1].Value, CultureInfo.InvariantCulture), tens = n % 100;
            return n + (tens is >= 11 and <= 13 ? "TH" : (n % 10) switch { 1 => "ST", 2 => "ND", 3 => "RD", _ => "TH" });
        }

        /// <summary>goal-pair-v1: the line under the scorer or the assister. n counts this goal; null = not certain, only what he did.</summary>
        internal static string Season(bool goal, int? n)
        {
            if (!English) return n is > 0 ? "시즌 " + n + "호 " + (goal ? "골" : "도움") : goal ? "득점" : "도움";
            string did = goal ? "goal" : "assist";
            if (n is not > 0) return goal ? "Goal" : "Assist";
            int tens = n.Value % 100;
            return n + (tens is >= 11 and <= 13 ? "th" : (n.Value % 10) switch { 1 => "st", 2 => "nd", 3 => "rd", _ => "th" }) + " " + did + " this season";
        }
        /// <summary>long-goal-v1: over the plate of a goal hardly anybody scores.</summary>
        internal static string Chance(double p)
        {
            int n = Math.Max(1, (int)Math.Round(p * 100));
            return English ? "That shot goes in " + n + "% of the time" : "이 슛이 들어갈 확률 " + n + "%";
        }
        internal static string OwnGoal(bool theirs) => English ? "Own goal" : theirs ? "자책골" : "상대 자책골";

        // null = no English for it
        private static string One(string text)
        {
            if (Words.TryGetValue(text, out var word)) return word;
            foreach (var (find, say) in Forms) if (find.Match(text) is { Success: true } hit) return say(hit);
            return null;
        }

        /// <summary>A line of a scene in English. Parts between " · " are said one by one; a part that is a name stays.</summary>
        internal static string En(string text)
        {
            if (string.IsNullOrEmpty(text)) return text;
            var parts = text.Split(" · ");
            for (int i = 0; i < parts.Length; i++) parts[i] = One(parts[i]) ?? parts[i];
            return string.Join(" · ", parts);
        }

        /// <summary>The big word on the goal plate. It must fit sixteen letters and never mix both languages: a word without English is GOAL!.</summary>
        internal static string Big(string word)
        {
            bool shout = word.EndsWith("!", StringComparison.Ordinal);
            string said = One(shout ? word[..^1] : word) ?? One(word);
            if (said == null || said.Length > 15) return "GOAL!";
            foreach (char c in said) if (c > 0x1100) return "GOAL!";
            return shout && !said.EndsWith("!", StringComparison.Ordinal) ? said + "!" : said;
        }

        internal static string Say(string text) => English ? En(text) : text;
    }
}
