using System;
using System.Threading;

namespace SeasonReview
{
    /// <summary>
    /// ball-chat-v1 (jacob 12-26 "5,9"): the fan chat hears where the ball is, so it stirs before the goal and not after it. The game's thread feeds the looks the
    /// broadcast graphics take anyway; the page asks for one short line of text. Three kinds of moments, ours (U) and theirs (T):
    /// near = the ball comes into the last twenty metres with that side on it, off = it was struck hard at the goal and did not go in, pen = it lies on the penalty spot.
    /// </summary>
    internal static class BallTalk
    {
        private const long Quiet = 9000, Judge = 1400, AfterGoal = 12000;
        private static string _json = "{\"n\":0}"; private static long _asked = long.MinValue / 2, _toldAt = long.MinValue / 2; private static int _n;
        private static long _scareAt, _until, _penAt; private static int _scare, _side;

        /// <summary>A page has asked in the last seconds.</summary>
        internal static bool Wanted(long now) => now - Volatile.Read(ref _asked) < 4000;
        /// <summary>The newest moment: n goes up by one with each, age = how long ago in ms. Any thread.</summary>
        internal static string Ask(long now)
        {
            Volatile.Write(ref _asked, now); string told = Volatile.Read(ref _json);
            return told.Length < 9 ? told : told.Substring(0, told.Length - 1) + ",\"age\":" + Math.Clamp(now - Volatile.Read(ref _toldAt), 0, 600000).ToString(System.Globalization.CultureInfo.InvariantCulture) + "}";
        }

        internal static void Clear() { _scare = _side = 0; _until = _penAt = 0; }

        /// <summary>Four times a second on the game's thread. attack: +1 = we play towards x = 105, 0 = not known. True = something was told.</summary>
        internal static bool Feed(CastMath.Ring ring, int attack, long now)
        {
            if (ring.Back(0) is not { } l || now - l.Ms > 1200) { _scare = 0; return false; }   // the picture stands still
            if (l.Cut) { _scare = _side = 0; return false; }   // one-play-v1: FM runs on to another moment, and between two clips every look is one
            if (now < _until) { _side = Zone(l, attack); return false; }
            if (now - _penAt > 60000 && CastPlay.Spot(ring) is { } pen) { _penAt = now; return Tell(pen.Ours ? "penU" : "penT", now); }
            if (attack == 0) { _side = 0; return false; }
            double depth = Math.Abs(l.BallX - CastMath.Length / 2) + CastMath.Length / 2, off = Math.Abs(l.BallY - CastMath.Width / 2);
            if (depth >= 104.7 && off < 4) { _until = now + AfterGoal; _scare = 0; return false; }   // in the net: the goal lines come by themselves
            if (_scare != 0)
            {
                if (now - _scareAt < Judge) return false;
                string kind = _scare > 0 ? "offU" : "offT"; _scare = 0; return Tell(kind, now);
            }
            if (ring.Back(1) is not { } was || l.Ms - was.Ms > 700) return false;
            double step = Math.Sqrt((l.BallX - was.BallX) * (l.BallX - was.BallX) + (l.BallY - was.BallY) * (l.BallY - was.BallY)), speed = step / Math.Max(.1, (l.Ms - was.Ms) / 1000d);
            int zone = Zone(l, attack), towards = l.BallX > CastMath.Length / 2 == attack > 0 ? 1 : -1;
            // struck hard from the front at the goal: depth grows, and the line of the ball ends between the posts or just beside them
            double before = Math.Abs(was.BallX - CastMath.Length / 2) + CastMath.Length / 2;
            if (depth >= 98 && off < 9 && speed is > 13 and < 45 && depth - before > step * .55 && before > 72) { _scare = towards; _scareAt = now; _side = zone; return false; }
            bool comes = zone != 0 && zone != _side && Behind(l, zone); if (zone == 0 || comes) _side = zone;
            return comes && Tell(zone > 0 ? "nearU" : "nearT", now);
        }

        private static int Zone(CastMath.Look l, int attack)
        {
            if (attack == 0 || Math.Abs(l.BallY - CastMath.Width / 2) > 25) return 0;
            return l.BallX > CastMath.Length - 20 ? attack : l.BallX < 20 ? -attack : 0;
        }

        /// <summary>The side that attacks there has the ball.</summary>
        private static bool Behind(CastMath.Look l, int zone)
        {
            l.Nearest(zone > 0 ? 1 : 2, l.BallX, l.BallY, out double own); l.Nearest(zone > 0 ? 2 : 1, l.BallX, l.BallY, out double other);
            return own < 3 && own < other;
        }

        private static bool Tell(string kind, long now)
        {
            bool near = kind[0] == 'n'; if (near && now - _toldAt < Quiet) return false;
            Volatile.Write(ref _toldAt, now); Volatile.Write(ref _json, "{\"n\":" + (++_n).ToString(System.Globalization.CultureInfo.InvariantCulture) + ",\"k\":\"" + kind + "\"}");
            return true;
        }
    }
}
