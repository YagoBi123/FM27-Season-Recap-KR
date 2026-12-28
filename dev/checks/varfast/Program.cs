using System;
using SeasonReview;
using static SeasonReview.VarLine;

// var-fast-v1: FM's own lines of three checks (12-24, 13:19 / 13:21 / 13:37 KST), read every 150 ms the way ReportPanel.InFmVar does.
internal static class Program
{
    private static int _bad;
    private static void Is(string what, object want, object got) { bool ok = Equals(want, got); if (!ok) _bad++; Console.WriteLine((ok ? "ok   " : "FAIL ") + what + (ok ? "" : $" want {want} got {got}")); }

    // lines: (ms the line appears, text). drop: ms the score goes back (-1 = never). Returns why the check ended and how long after `call`.
    private static (string Why, double Late) Play((int At, string Text)[] lines, int call, bool quick, int drop = -1)
    {
        var w = new VarWatch(); w.Score(0, 0, 0); w.Score(150, 1, 0);
        for (int ms = 300; ms < 60000; ms += 150)
        {
            bool was = w.On;
            string why = w.Score(ms, drop >= 0 && ms >= drop ? 0 : 1, 0);
            if (why != null) return (why, (ms - call) / 1000.0);
            string now = ""; foreach (var l in lines) if (ms >= l.At) now = l.Text;
            why = w.Listening(ms) ? w.Line(ms, w.On && quick ? ReadCall(now) : Read(now)) : null;
            if (why != null && was && !w.On) return (why, (ms - call) / 1000.0);
        }
        return ("never", -1);
    }

    private static int Main()
    {
        const string stands = "심판이 아무런 문제도 발견하지 못했습니다! 골이 인정되네요!";
        var real = new[]
        {
            new[] { (6000, "Tony Harrington이 명확한 판정을 위해 VAR을 요청합니다."), (8400, stands), (9000, "김민수, Justin을 따돌리고 지나칩니다"), (9900, "공이 나가 스로인입니다") },
            new[] { (6000, "Tony Harrington이 VAR 결과를 듣는 중입니다."), (8550, stands), (9150, "Stevens, Durmiši를 찾아 패스를 찔러줍니다") },
            new[] { (6000, "Simon Hooper가 VAR을 확인 중입니다."), (8400, stands), (9000, "Gilbert, Durmiši를 향한 좋은 패스입니다") },
        };
        foreach (var r in real)
        {
            var old = Play(r, r[1].Item1, false); var now = Play(r, r[1].Item1, true);
            Console.WriteLine($"     before {old.Late:0.00} s ({old.Why}), now {now.Late:0.00} s ({now.Why})");
            Is("ends as stands", "goal stands", now.Why); Is("within one look", true, now.Late <= .15); Is("was late before", true, old.Late > 2.9);
        }
        // A goal that is off never reads as "stands"; the score tells it, as before.
        foreach (var off in new[] { "골이 인정되지 않습니다!", "오프사이드! 골이 취소됩니다", "주심이 골을 인정하지 않았습니다", "골이 무효로 선언됩니다", "The goal is ruled out", "The goal does not stand", "골이 인정됩니다... 아니, 오프사이드입니다!" })
        {
            Is("never stands: " + off, true, ReadCall(off) != Says.Stands);
            Is("score ends it: " + off, "goal taken back", Play(new[] { (6000, "Simon Hooper가 VAR을 확인 중입니다."), (8400, off) }, 8400, true, 10200).Why);
        }
        // Not a call: keeps waiting.
        foreach (var no in new[] { "골이 인정될까요?", "골이 인정될지 지켜봐야 합니다", "골로 인정됩니다?", "골 인정 여부를 살핍니다", "Will it be given? The goal stands if he was onside?", "골킥이 인정됩니다", "He is given a free kick near goal", "Pérez의 능력이 인정됩니다", "오프사이드입니다", "", null })
            Is("nothing: " + (no ?? "null"), Says.Nothing, ReadCall(no));
        Is("still checking", Says.Checking, ReadCall("Simon Hooper가 VAR을 확인 중입니다."));
        Is("english stands", Says.Stands, ReadCall("No problem found! The goal stands!"));
        // Unknown wording: the old quiet time still ends it.
        Is("unknown wording", "FM moved on", Play(new[] { (6000, "Simon Hooper가 VAR을 확인 중입니다."), (8400, "경기가 다시 시작됩니다") }, 8400, true).Why);
        // Outside a check the plain sentence starts and ends nothing.
        Is("no check, no change", Says.Nothing, Read(stands));
        Console.WriteLine(_bad == 0 ? "ALL OK" : _bad + " FAILED");
        return _bad;
    }
}
