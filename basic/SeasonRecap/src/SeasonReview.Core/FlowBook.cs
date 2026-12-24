using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>fm-flow-v1: the match flow from the figures the plugin reads anyway, for editions without the Yagobi page.
    /// Same sums as gsMomo and the flow page in live/app.js. One sample a match minute; no timer, no storage.</summary>
    internal sealed class FlowBook
    {
        internal struct Turn { internal int Span, Lean; internal bool Shots; internal double Us, Them; }

        private struct Mark { internal int Min; internal double Xu, Xt; internal double? Su, St; }
        private readonly List<Mark> _marks = new();
        private string _match;

        internal void Add(string match, int minute, double? xgUs, double? xgThem, double? shotsUs, double? shotsThem)
        {
            if (match != _match) { _match = match; _marks.Clear(); }
            if (minute < 0 || xgUs is not double xu || xgThem is not double xt) return;
            // another match under the same name, or a clock that went back
            if (_marks.Count > 0 && minute < _marks[^1].Min) { if (_marks[^1].Min - minute < 3) return; _marks.Clear(); }
            if (_marks.Count > 0 && _marks[^1].Min == minute) return;
            if (_marks.Count >= 140) _marks.RemoveAt(0);
            _marks.Add(new Mark { Min = minute, Xu = xu, Xt = xt, Su = shotsUs, St = shotsThem });
        }

        /// <summary>Five-minute swings, -100..100 of the biggest one, the last eighteen; from = number of the first.</summary>
        internal float[] Bars(int minute, out int from)
        {
            var all = new List<double>(24);
            for (int start = 0; start < minute; start += 5)
            {
                int end = Math.Min(minute, start + 5);
                Mark? a = start == 0 ? new Mark { Su = 0, St = 0 } : null, b = null;
                foreach (var m in _marks) { if (m.Min <= start) a = m; if (m.Min <= end) b = m; }
                if (a is not Mark x || b is not Mark y || y.Min <= start) { all.Add(0); continue; }
                double shots = Rise(x.Su, y.Su) - Rise(x.St, y.St);
                all.Add(Math.Max(0, y.Xu - x.Xu) - Math.Max(0, y.Xt - x.Xt) + shots * .08);
            }
            from = Math.Max(0, all.Count - 18);
            double peak = .05; for (int i = from; i < all.Count; i++) peak = Math.Max(peak, Math.Abs(all[i]));
            var bars = new float[all.Count - from];
            for (int i = 0; i < bars.Length; i++) bars[i] = (float)Math.Round(100 * all[from + i] / peak);
            return bars;
        }

        /// <summary>The last ten minutes (or what there is of them, three at least): who pushed, and the figures for the sentence.</summary>
        internal bool Lately(int minute, out Turn turn)
        {
            turn = default;
            if (_marks.Count < 2) return false;
            var now = _marks[^1]; Mark? then = null;
            foreach (var m in _marks) if (m.Min <= minute - 10) then = m;
            if (then == null && minute - _marks[0].Min >= 3) then = _marks[0];
            if (then is not Mark old || now.Min <= old.Min || now.Xu < old.Xu || now.Xt < old.Xt) return false;
            double su = Rise(old.Su, now.Su), st = Rise(old.St, now.St), xu = now.Xu - old.Xu, xt = now.Xt - old.Xt, lean = xu - xt + (su - st) * .08;
            turn = new Turn { Span = minute - old.Min, Lean = lean > .12 ? 1 : lean < -.12 ? -1 : 0, Shots = su + st > 0 };
            turn.Us = turn.Shots ? su : xu; turn.Them = turn.Shots ? st : xt;
            return true;
        }

        private static double Rise(double? a, double? b) => a is double x && b is double y ? Math.Max(0, y - x) : 0;
    }
}
