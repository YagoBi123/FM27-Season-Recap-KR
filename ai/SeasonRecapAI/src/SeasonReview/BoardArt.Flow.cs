using System;
using System.Collections.Generic;
using System.Globalization;

namespace SeasonReview
{
    /// <summary>fm-flow-v1: 경기 흐름. Five-minute columns (ours up), the goals where they fell, one sentence.
    /// Look = flowHtml in live/mod-chatboard.js; a change belongs in both.</summary>
    internal sealed partial class BoardArt
    {
        private const float FlowMid = 54f, FlowMark = 24f;

        internal struct Goal { internal float Minute; internal bool Ours; internal string Face; }

        internal sealed class Flow : Card
        {
            internal string Head = "", Sub = "";
            private float FlowW => 220.4f + (End - 436f); private float FlowX => End - FlowW;   // the axis has all the new room
            internal Flow() { Tag = "경기 흐름"; }
            internal float[] Bars = Array.Empty<float>();   // -100..100
            internal int From, Now;                         // number of the first column (late in a long match), minute
            internal bool Spread;                           // the columns share the whole axis instead of five minutes each
            internal Goal[] Goals = Array.Empty<Goal>();
            private int Top => Math.Max(15, (int)Math.Ceiling(Math.Max(Now, Spread ? 0 : (From + Bars.Length) * 5) / 15.0) * 15);
            internal int Last => Top;
            internal float X(float minute) => FlowX + FlowW * Math.Min(Top, Math.Max(0f, minute)) / Top;
            internal float Step => Spread ? FlowW / Math.Max(1, Bars.Length) : 5f * FlowW / Top;
            /// <summary>What the still picture depends on; the columns and marks are not in it.</summary>
            internal override string Stamp => "flow|" + Tag + "|" + Head + "|" + Sub + "|" + Top;
            /// <summary>False in the first minutes, when there is nothing to draw yet.</summary>
            internal bool Speaks { get { foreach (float v in Bars) if (Math.Abs(v) >= 8f) return true; return false; } }

            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                art.Saying(g, Head, Sub, 16f, FlowX - 46f, tone, false, Tall);
                g.Box(FlowX, FlowMid, FlowW, 1f, tone.Axis, tone.Axis);
                int top = Last, every = top > 60 ? 30 : 15;
                for (int m = 0; top - m > top * .17f; m += every)
                {
                    string t = m.ToString(CultureInfo.InvariantCulture);
                    art.Text(g, t, 600, 12f, m == 0 ? FlowX : X(m) - art.Measure(t, 600, 12f) / 2f, 92.8f, tone.Soft);
                }
                string end = top.ToString(CultureInfo.InvariantCulture);
                art.Text(g, end, 600, 12f, FlowX + FlowW - art.Measure(end, 600, 12f), 92.8f, tone.Soft);
            }

            /// <summary>The two badges, the columns one after another, then each goal with its column.</summary>
            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part>
                {
                    new() { Id = "us", Look = Look.OurCrest, Move = Move.None, X = FlowX - 24f, Y = 31f, W = 20f, H = 20f },
                    new() { Id = "them", Look = Look.TheirCrest, Move = Move.None, X = FlowX - 24f, Y = 58f, W = 20f, H = 20f }
                };
                float step = Step;
                for (int i = 0; i < Bars.Length; i++)
                {
                    float v = Math.Max(-100f, Math.Min(100f, Bars[i])); if (Math.Abs(v) < 2f) continue;
                    float h = (float)Math.Round(4f + 22f * Math.Abs(v) / 100f); bool ours = v > 0f;
                    list.Add(new Part { Id = "b" + (From + i), Look = ours ? Look.Ours : Look.Theirs, Move = ours ? Move.Up : Move.Down,
                        X = FlowX + (Spread ? i : From + i) * step, Y = ours ? FlowMid - h : FlowMid + 1f, W = step * .82f, H = h, At = BarAt(i, Bars.Length), For = .3f });
                }
                for (int i = 0; i < Goals.Length; i++)
                {
                    var goal = Goals[i]; int near = Math.Max(0, Math.Min(Bars.Length - 1, (int)((X(goal.Minute) - FlowX) / step) - (Spread ? 0 : From)));
                    list.Add(new Part { Id = "g" + goal.Minute.ToString(CultureInfo.InvariantCulture) + (goal.Ours ? "u" : "t") + i, Look = goal.Face != null ? Look.Face : Look.Ball, Face = goal.Face,
                        Move = Move.Pop, X = X(goal.Minute) - FlowMark / 2f, Y = goal.Ours ? 27f : 58f, W = FlowMark, H = FlowMark, Edge = 2f, Ink = 0xffffff, At = .12f + BarAt(near, Bars.Length), For = .35f });
                }
                return list.ToArray();
            }
        }

        private static float BarAt(int i, int count) => .2f + .6f * i / Math.Max(1, count);
    }
}
