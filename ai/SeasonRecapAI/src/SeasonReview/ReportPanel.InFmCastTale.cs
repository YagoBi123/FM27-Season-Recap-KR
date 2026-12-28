using System;
using System.Collections.Generic;
using System.Globalization;

namespace SeasonReview
{
    // cast-tale-v1 (jacob 12-26 "38 39 40 41 42 44좋고 A유지하자"): when the six come. What they tell: Core/CastTale, how they look: Core/CastTaleScenes. They wait in the same line as the
    // other scenes of the match (MakeCastScene): the same calm minute, the same limits, one at a time.
    internal sealed partial class ReportPanel
    {
        /// <summary>All cards of a scene together in one match, whatever their kinds: with seventeen kinds the limits of each alone would let far too many through.</summary>
        private const int CastSceneMost = 10;
        private int _castScenesUp;
        private readonly CastPlay.FlagWatch _castFlags = new(); private readonly CastPlay.CrossWatch _castCrosses = new();
        private CastPlay.Line _castLine; private int _castLineSide; private long _castLineSeen, _castLineLook = -1, _castBatMs; private bool _castCrossShown;

        private void ClearCastTale() { _castScenesUp = 0; _castFlags.Clear(); _castCrosses.Clear(); _castLine = null; _castLineSide = 0; _castLineSeen = _castBatMs = 0; _castLineLook = -1; _castCrossShown = false; }

        // Four times a second while FM shows the pitch, also while the picture stands: the flag goes up when play stops.
        private void NoteCastTale(LiveMatch.Detail m, bool right, bool moves)
        {
            var ring = _castFeed.Ring; long at = Environment.TickCount64;
            if (moves && !_castCrossShown && _castPick.Contains("cross") && FirstMinuteNumber(m.time ?? "") is >= 0 and <= 45) _castCrosses.Take(ring, right);
            if (!_castPick.Contains("offside")) return;
            var off = LiveMatch.ReadStat(m.hStats, m.aStats, "Offsides");
            if (off.HasHome) _castFlags.Count(m.mineHome ? 1 : 2, off.Home, at); if (off.HasAway) _castFlags.Count(m.mineHome ? 2 : 1, off.Away, at);
            if (ring.Back(0) is not { } look || look.Ms == _castLineLook && at - look.Ms > 3000) return; _castLineLook = look.Ms;
            for (int side = 1; side <= 2; side++)
                if (_castFlags.Up(side, at) && CastPlay.Offside(ring, right, at, side) is { } line && at - line.Ms > 1800 && _castFlags.Take(side, line.Ms)) { _castLine = line; _castLineSide = side; _castLineSeen = at; }
        }

        private CastScene MakeCastTale(string kind, LiveMatch.Detail m, CastMath.Ring ring, bool right, long at, string when)
        {
            switch (kind)
            {
                case "offside":
                    if (_castLine is not { } line) return null; _castLine = null; if (at - _castLineSeen > 10000) return null;
                    return _castLineSide == 2 ? new CastOffside { S = line, Theirs = true, Name = CastFoeName(m, line.No), When = when } : CastHim(new CastOffside { S = line, When = when }, line.No);
                case "bat": return GoalClip.Tried(m.mineHome, 0, 1500, 9000) is { All: { Count: >= 3 } all } today && all[^1].Result != 'g' && today.Ms != _castBatMs ? CastBatOf(today) : null;
                case "miss": return CastPlay.Missed(ring, right, at) is { } wide && CastMath.Fresh(ring, wide.Ms) ? CastHim(new CastWide { S = wide, When = when }, wide.No) : null;
                case "clutch": return CastPlay.Stopped(ring, right, CastKeeperNo()) is { } held ? new CastHeld { S = held, Name = held.No + "번 " + CastWho(held.No), When = when } : null;
                case "pull": return CastPlay.Drew(ring, right) is { } pull ? CastHim(new CastPull { S = pull, To = CastWho(pull.To), When = when }, pull.From) : null;
                default: return null;
            }
        }

        // His how manieth shot it was is said only when FM has counted as many as were seen.
        private CastBat CastBatOf(CastPlay.Tries today)
        {
            _castBatMs = today.Ms; int seen = today.All.Count; return CastHim(new CastBat { S = today, Turn = CastMan(today.No)?.shots is { } n && n == seen ? seen : 0 }, today.No);
        }

        /// <summary>The goal of a man who had tried before: it stands with the scorer card, as the other graphics of a goal do.</summary>
        private CastBat CastBatGoal(LiveMatch.Detail m, int no)
        {
            if (no <= 0 || !_castOn.Contains("bat") || CastTimes("bat") >= CastMost("bat") || GoalClip.Tried(m.mineHome, no, 0, 60000) is not { All: { Count: >= 3 } all } today || all[^1].Result != 'g') return null;
            var bat = CastBatOf(today); bat.Goal = true; return bat;
        }

        private CastCross MakeCastCross()
        {
            if (_castCrossShown || !_castOn.Contains("cross") || _castCrosses.All.Count < 5) return null;
            _castCrossShown = true; int third = _castCrosses.Most(out int most); return new CastCross { S = new List<CastPlay.Landing>(_castCrosses.All), Third = third, Most = most };
        }

        private static string[] CastTaleWords(CastScene scene) => scene switch
        {
            CastOffside o => new[] { o.Name, o.Theirs ? "foe" : "" },
            CastBat b => new[] { b.Name, b.S.All.Count.ToString(CultureInfo.InvariantCulture), b.Goal ? "goal" : "" },
            CastHeld h => new[] { CastName(h.Name), h.S.Us.ToString(CultureInfo.InvariantCulture), h.S.Them.ToString(CultureInfo.InvariantCulture) },
            CastPull p => new[] { p.Name, p.To, p.S.Men.ToString(CultureInfo.InvariantCulture) },
            CastCross c => new[] { c.S.Count.ToString(CultureInfo.InvariantCulture), c.Most * 2 > c.S.Count ? c.Third == 0 ? "왼쪽" : c.Third == 1 ? "가운데" : "오른쪽" : "" },
            _ => null,
        };
    }
}
