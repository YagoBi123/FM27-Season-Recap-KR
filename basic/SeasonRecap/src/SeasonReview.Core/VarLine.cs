using System;

namespace SeasonReview
{
    // var-down-v1: what FM's commentary line says about a video check. Text only, no FM or Unity objects.
    internal static class VarLine
    {
        internal enum Says { Nothing, Checking, Stands, Off }

        private static readonly string[] Waiting = { "확인 중", "확인중", "검토 중", "검토하고", "판독 중", "checking", "check in progress", "reviewing", "under review", "being reviewed", "taking a look", "looking at" };
        private static readonly string[] Gone = { "취소", "무효", "인정되지", "인정하지", "오프사이드", "disallow", "ruled out", "overturn", "no goal", "won't count", "will not count", "offside", "not stand" };
        private static readonly string[] Kept = { "인정", "유효", "골이 맞", "stands", "will stand", "confirmed", "is given", "awarded" };

        private static readonly string[] NotOff = { "오프사이드가 아", "오프사이드는 아", "not offside", "wasn't offside", "no offside" };
        private static readonly string[] Refused = { "인정 안", "인정이 안", "유효하지 않" }, Asking = { "?", "까요", "만약", "여부", "whether" };

        internal static Says Read(string line)
        {
            if (string.IsNullOrEmpty(line) || !About(line)) return Says.Nothing;
            if (Has(line, Waiting)) return Says.Checking;
            // var-plain-v1: "오프사이드가 아닙니다" is no call against the goal, and "인정될까요?" or "인정 안 됩니다" is none for it.
            string rest = line; foreach (string not in NotOff) rest = rest.Replace(not, "", StringComparison.OrdinalIgnoreCase);
            if (Has(rest, Gone) || Has(line, Refused)) return Says.Off;
            return Has(line, Kept) && !Has(line, Asking) ? Says.Stands : Says.Checking;
        }

        // var-fast-v1 (jacob 12-24 "var 골인정뜨는거 좀 늦는듯?"): FM gives the call without the word VAR ("심판이 아무런 문제도 발견하지 못했습니다! 골이
        // 인정되네요!", three checks out of three), so the plate waited out the quiet time and turned 3.5 s late. While a check runs, a sentence that
        // plainly says the goal counts ends it at once. Anything less plain still waits, and a goal that is off is still told by the score.
        private static readonly string[] Given = { "골이 인정되네", "골이 인정됩니다", "골이 인정됐", "골이 인정되었", "골이 인정된다", "골을 인정합니다", "골을 인정했", "골로 인정됩니다", "골로 인정됐", "골로 인정되었", "득점이 인정됩니다", "득점이 인정됐", "득점이 인정되었", "득점이 인정되네", "goal stands", "goal will stand", "goal is given", "goal is awarded", "goal is confirmed", "goal has been given", "goal has been awarded" };
        private static readonly string[] Unsure = { "?", "않", "아니", "만약", "여부", "whether", " if ", "n't", " not " };

        internal static Says ReadCall(string line)
        {
            var says = Read(line);
            if (says != Says.Nothing || string.IsNullOrEmpty(line)) return says;
            return Has(line, Given) && !Has(line, Gone) && !Has(line, Unsure) && !Has(line, Waiting) ? Says.Stands : Says.Nothing;
        }

        internal static bool Waits(string words) => Has(words, Waiting);

        private static bool About(string line)
        {
            for (int at = line.IndexOf("VAR", StringComparison.Ordinal); at >= 0; at = line.IndexOf("VAR", at + 3, StringComparison.Ordinal))
                if ((at == 0 || !Letter(line[at - 1])) && (at + 3 >= line.Length || !Letter(line[at + 3]))) return true;   // never inside a name
            return line.Contains("비디오 판독", StringComparison.Ordinal) || line.Contains("video assistant", StringComparison.OrdinalIgnoreCase);
        }

        private static bool Letter(char c) => c is >= 'A' and <= 'Z' or >= 'a' and <= 'z';

        private static bool Has(string line, string[] words)
        {
            foreach (var word in words) if (line.Contains(word, StringComparison.OrdinalIgnoreCase)) return true;
            return false;
        }
    }

    // Is the newest goal under review? The clock is monotonic milliseconds.
    internal sealed class VarWatch
    {
        internal const long After = 45000, Quiet = 3500, Longest = 120000;
        private long _goalAt = long.MinValue, _since, _lastSaid;
        private int _hs = -1, _as = -1;
        internal bool On { get; private set; }

        internal void Clear() { _goalAt = long.MinValue; _hs = _as = -1; On = false; }

        /// <summary>The commentary is only worth reading for a while after a goal, and until a running check has ended.</summary>
        internal bool Listening(long now) => On || _goalAt != long.MinValue && now - _goalAt < After;

        /// <summary>Null = no change. Otherwise why the check began or ended.</summary>
        internal string Score(long now, int hs, int away)
        {
            if (hs < 0 || away < 0) return null;
            bool first = _hs < 0, up = !first && (hs > _hs || away > _as), down = !first && (hs < _hs || away < _as);
            _hs = hs; _as = away;
            if (up) _goalAt = now;
            if (down) _goalAt = long.MinValue;
            if (!On || !up && !down) return null;
            On = false;
            return down ? "goal taken back" : "another goal";
        }

        internal string Line(long now, VarLine.Says says)
        {
            if (!On)
            {
                if (says != VarLine.Says.Checking || !Listening(now)) return null;
                On = true; _since = _lastSaid = now;
                return "checking";
            }
            if (says == VarLine.Says.Checking) _lastSaid = now;
            string why = says == VarLine.Says.Stands ? "goal stands" : says == VarLine.Says.Off ? "goal off" :
                now - _lastSaid > Quiet ? "FM moved on" : now - _since > Longest ? "too long" : null;
            if (why == null) return null;
            On = false; _goalAt = long.MinValue;   // one check per goal
            return why;
        }
    }
}
