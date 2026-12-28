using System;

namespace SeasonReview
{
    /// <summary>film-stay-v1 (jacob 12-26 "이 모드 하이라이트 끝까지 유지하게할까"): how long the film picture of a goal stays. FM names no end of what it shows after a goal
    /// (in the logs its clip was over already when the picture came), so several signs are looked at and the first one ends it.</summary>
    internal sealed class FilmStay
    {
        internal const double Longest = 45, LongestReplay = 90, OffFor = 1.2, KickFor = .5;   // seconds; no sign at all may keep his name over the match for longer
        // Between the goal, the celebration and the replay FM says "no pitch" for 0.6 s to more than 1.2 s although it never leaves it (PC 12-27: Bird 33', Miller 74'; Bird 19' for longer than 2.5 s, and the replays went on for two minutes).
        private const double Early = 30, OffEarly = 5, OffReplay = 5, AfterReplay = 2.5, Leap = 10;   // AfterReplay: play on the pitch after the last replay; between two of them FM cuts faster
        private double _off, _kick, _after; private bool _shown; private int _clip, _minute, _offSlice; private double _gapFor, _gapLead; private string _gaps = "";
        /// <summary>For the log: each time the pitch was away, how long and how many match seconds the clock ran ahead of real time in it.</summary>
        internal string Gaps => _gaps + (_offSlice >= 0 ? Gap() : "");
        private string Gap() => FormattableString.Invariant($" {_gapFor:0.0}s/{_gapLead:+0;-0;0}");
        /// <summary>Seconds it has been up; the time FM stands still is not counted.</summary>
        internal double Up { get; private set; }

        /// <summary>clip: where the clip begins that FM has chosen now, whether it still runs or comes next.</summary>
        internal void Start(int clip, int minute) { _off = _kick = _after = Up = 0; _shown = false; _clip = clip; _minute = minute; _offSlice = -1; _gaps = ""; }

        /// <summary>Why it goes now, or null while it stays. runs: FM is inside the chosen clip. spot: metres between the ball and the middle of the pitch, -1 = not known.</summary>
        internal string Look(double passed, bool stopped, bool replay, bool grass, bool runs, int clip, double spot, int minute, int slice = -1)
        {
            if (stopped) return null;
            passed = Math.Clamp(passed, 0, .5); Up += passed;
            _off = grass ? 0 : _off + passed;
            // board-leave-v1 (PC 12-28: it lay over FM's board of figures for some seconds): in the short gaps of a celebration the match clock keeps its pace,
            // on the board it runs ahead. slice: a quarter of a match second, -1 = not known.
            if (grass || replay) { if (_offSlice >= 0 && _gaps.Length < 90) _gaps += Gap(); _offSlice = -1; } else if (_offSlice < 0) _offSlice = slice;
            if (_offSlice >= 0) { _gapFor = _off; _gapLead = (slice - _offSlice) / 4d - _off; }
            if (_offSlice >= 0 && _off >= .5 && slice - _offSlice >= (_off + Leap) * 4) return "the board of figures is up";
            if (_off >= (replay ? OffReplay : Up - _off < Early ? OffEarly : OffFor)) return "the pitch is gone";
            if (Up >= (replay || _shown ? LongestReplay : Longest)) return "safety time";
            if (replay) { _kick = _after = 0; _shown = true; return null; }   // the goal once more
            if (_shown && grass && (_after += passed) >= AfterReplay) return "the replays are over";
            if (runs && clip != _clip) return "the next clip runs";
            if (_minute >= 0 && minute > _minute + 2) return "the clock went on";
            // The ball may be put on the spot while they still celebrate: only when it lay there and is played away the match goes on.
            if (spot is >= 0 and < 1.5) _kick += passed;
            else if (spot >= 3) { if (_kick >= KickFor) return "kick-off"; _kick = 0; }
            return null;
        }
    }
}
