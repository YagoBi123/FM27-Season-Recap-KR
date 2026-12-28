using System;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private DateTime _ifNextSwitch, _ifAllLogAt;
        private int _ifDelay;

        private void TickInFm()
        {
            // Fable R-1: only while a match is live (or one of our pieces is up).
            var start = DateTime.UtcNow;
            ObserveOverlaySession();
            bool quickLive = LiveMatch.LiveNow;
            if (_quickLive != quickLive) { _quickLive = quickLive; _ifNextSwitch = default; }
            if (InFmPerf.Enabled) _perfFrameUtc = start;
            if ((start >= _ifNextSwitch || InFmPushStore.PollAsked) && (_ifNextSwitch == DateTime.MinValue || InFmPushStore.PollAsked || _igObject != null || _infoObject != null || _scorerObject != null || _ppObject != null || _moObject != null || KickWatch.At != 0 || LiveMatch.FullTimeNow != null || _ipObject != null || _recapOn || _open || LiveMatch.LiveNow))
            {
                InFmPushStore.PollAsked = false;
                try
                {
                    SyncInFmSwitches();
                }
                catch (Exception) { }
                try { QuickSwitches(); } catch (Exception ex) { QuickFailure(ex); }
                _ifNextSwitch = start.AddSeconds(LiveMatch.LiveNow || _open || AnyInFmActive() ? 3 : 30);
            }
            TickArrange(start);   // arrange-v1: one field read while it is closed
            // The quick controller must outlive the last piece it switched off.
            if (_quickOn || _quick != null)
                try { ServiceQuick(quickLive); } catch (Exception ex) { QuickFailure(ex); }
            if (InFmCost.AllOff) return;
            SampleInFmSpoiler(start);
            TickPauseHold(start);   // pause-keep-v1
            try { TickPauseAll(); } catch (Exception ex) { PauseAllFailed(ex); }   // pause-all-v1: one field read while FM runs
            TickInFmHold(start);   // hold-v1: what the user is adjusting does not run out of time
            using (LiveAlloc.Measure(LiveAlloc.Move))
            using (InFmPerf.Enabled && (_moveOn || _activeResize != null || _hovSets.Count > 0) ? new InFmPerf.Timer(PerfPart.Move) : default)
            {
                TickInFmMove(start);
                try { TickHoverReveal(); } catch (Exception) { }
            }
            try { using (LiveAlloc.Measure(LiveAlloc.Bottom)) TickFmBottom(_ifAside); } catch (Exception) { }   // fm-bottom-v1
            if (_partsOn) _partsFrames++;
            if (_weblookOn) _weblookFrames++;
            try
            {
                if (_setsOn) LogInFmSetsMinute(start);
                LogInFmAllMinute(start);
                if (_partsOn) LogInFmPartsMinute(start);
                if (_weblookOn) LogInFmWeblookMinute(start);
            }
            catch (Exception) { }
        }

        private static bool IsShootoutOrBreak(string period, string min)
        {
            string p = period ?? "";
            if (p.IndexOf("pen", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("shoot", StringComparison.OrdinalIgnoreCase) >= 0) return true;
            string m = (min ?? "").Trim();
            return m.StartsWith("00:00", StringComparison.Ordinal) && p.Length > 0 && p.IndexOf("First", StringComparison.OrdinalIgnoreCase) < 0;
        }

        private bool AnyInFmActive() => _quick != null || _igOn || DeskEnabled || _scorerOn || _ppOn || _recapOn || _setsOn || IsInFmPushChannelOn() || CountInFmDocs() > 0;
        private int CountInFmDocs() => (_quick != null ? 1 : 0) + (_igObject != null ? 1 : 0) + (_infoObject != null ? 1 : 0) +
            (_scorerObject != null ? 1 : 0) + (_ppObject != null ? 1 : 0) + (_ipObject != null ? 1 : 0) +
            (_pkObject != null ? 1 : 0) + (_subObject != null ? 1 : 0) + (_moObject != null ? 1 : 0);
        private void LogInFmAllMinute(DateTime now) {
            if (_ifAllLogAt == DateTime.MinValue) { _ifAllLogAt = now; return; }
            if ((now - _ifAllLogAt).TotalSeconds < 60) return;
            _ifAllLogAt = now;
            if (!AnyInFmActive()) return;
            double sum = 0; void Add(double v) { if (v >= 0) sum += v; }
            Add(_igCreateMs); Add(_infoCreateMs); Add(_scorerCreateMs); Add(_ppCreateMs); Add(_ipCreateMs);
            static string Ms(double v) => v < 0 ? "-" : v.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture);
            Plugin.L.LogInfo($"In-FM all last minute: documents {CountInFmDocs()}, build ms {sum:0.0} (goal {Ms(_igCreateMs)}, info {Ms(_infoCreateMs)}, scorer {Ms(_scorerCreateMs)}, pp {Ms(_ppCreateMs)}, push {Ms(_ipCreateMs)}).");
        }

        private static int Whole(string v) => int.TryParse(v, System.Globalization.NumberStyles.Integer, System.Globalization.CultureInfo.InvariantCulture, out var n) ? n : -1;

        private static string Short(string club)
        {
            if (string.IsNullOrEmpty(club)) return "?";
            club = club.Trim();
            return club.Length <= 14 ? club : club.Substring(0, 13) + "...";
        }
    }
}
