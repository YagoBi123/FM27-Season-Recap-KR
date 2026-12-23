using System;
using System.Diagnostics;
using System.Globalization;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // The live builders own the hosts, iterators, textures and movers throughout.
        // A warm turn only advances one of those iterators. No dummy panel or second tree.
        [Flags]
        private enum KickPart { None = 0, Goal = 1, Scorer = 2, Pp = 4, Push = 8, Info = 16, All = 31 }

        private readonly record struct KickStyle((string, string) Font, int Width, int Height,
            float Text, bool Thin, bool Hover, bool Move, bool Web, int Config, SkinParts Skins,
            string Set, string Place, float ScorerScale, bool Four,
            (string Csv, bool Json, bool Cond, bool Body, bool Injury) Cols);

        private KickStyle KickStyleNow() => new(PanelFontKey, Screen.width, Screen.height,
            InFmTextK(), _uiThin && !_moveBroken, _uiHover, _moveOn && !_moveBroken, _weblookOn,
            _infmCfgSig, _skinIds, _setsActiveId, _scorerPlace, InFmCfg.ScaleFactor("scorer"),
            !_infmNamed.Contains("-fotmob4"), CurrentPpColsSig());

        private KickPart _kickWarm, _kickReady, _kickWait, _kickFailed, _kickTurn;
        private KickStyle _kickStyle;
        // At most one inactive, unpublished host. The builder iterator owns
        // its PendingDocument and disposes it if its warm window is cancelled.
        private KickPart _kickDraft;
        private KickStyle _kickDraftStyle;
        private PanelSettings _kickDraftPanel;
        private void ClearKickDraft()
        {
            _kickDraft = KickPart.None;
            _kickDraftPanel = null;
        }

        private void CancelKickDraft()
        {
            var draft = _kickDraft;
            ClearKickDraft();
            if (draft == KickPart.Info && _infoObject == null) { _deskSteps?.Dispose(); _deskSteps = null; }
            if (draft == KickPart.Goal && _igObject == null) { _igSteps?.Dispose(); _igSteps = null; }
            if (draft == KickPart.Scorer && _scorerObject == null) { _scorerSteps?.Dispose(); _scorerSteps = null; }
        }
        private PanelSettings _kickPanel;
        private Action _kickAction;
        private DateTime _kickQuiet, _kickLast, _kickPoll, _kickDay;
        private (string Date, string Home, string Away) _kickFixture;
        private (DateTime Day, string Save, string Start, string Club, string Season) _kickCompleted;
        private (string Flow, string Screen, int W, int H, bool Card) _kickView;
        private string _kickScreen;
        private bool _kickBound, _kickPlayed;
        private int _kickCursor, _kickFrame = -2;
        private double _kickPeak;

        private void StopKickWindow()
        {
            if (_kickDraft != 0) CancelKickDraft();
            _kickQuiet = _kickPoll = default;
            _kickWait = _kickTurn = KickPart.None;
        }

        private void KickLog(string message)
        {
            if (!_hitchLab) return;
            try { Plugin.L.LogInfo("[infm-build] warm " + message); } catch (Exception) { }
        }

        private bool Parked(KickPart p) => ((_kickWarm | _kickDraft) & p) != 0;

        // Keep delivery of a real menu notification independent of the optional push warm-up.
        private bool HoldKickBuild(string id) => id switch
        {
            "goal" => (_kickWait & KickPart.Goal) != 0,
            "scorer" => (_kickWait & KickPart.Scorer) != 0,
            "info" => (_kickWait & KickPart.Info) != 0,
            "pp" => (_kickWait & KickPart.Pp) != 0,
            "push" => ((_kickWait | _kickWarm) & KickPart.Push) != 0 && !_ipPendingAny,
            _ => false
        };

        private void DropKick(KickPart parts, string why, bool boundary = false)
        {
            if ((_kickDraft & parts) != 0) CancelKickDraft();
            _kickWarm &= ~parts;
            _kickReady &= ~parts;
            if ((parts & KickPart.Goal) != 0 && (_igObject != null || _igSteps != null)) HideInFmGoal(why);
            if ((parts & KickPart.Scorer) != 0 && (_scorerObject != null || _scorerSteps != null)) DestroyScorerDocument(why);
            if ((parts & KickPart.Info) != 0) HideInFmInfo(why);
            if ((parts & KickPart.Pp) != 0 && (_ppObject != null || _ppSteps != null)) HideInFmPp(why);
            if ((parts & KickPart.Push) != 0 && HasFixturePushState)
            {
                // Only notifications can outlive a fixture. HideInFmPush rebuilds their wanted
                // mask and BindPendingPush still measures TTL from the original arrival time.
                if (boundary && _careerLoaded && _ipPendingAny)
                {
                    _ipPendingAny = false;
                    for (int i = 0; i < IpSlotCount; ++i)
                    {
                        if (_ipPending[i].Id == null) continue;
                        if (string.Equals(JsonStr(_ipPending[i].Item, "kind"), "notice", StringComparison.OrdinalIgnoreCase))
                            _ipPendingAny = true;
                        else _ipPending[i] = default;
                    }
                }
                HideInFmPush(why, keepPending: !boundary || _careerLoaded);
            }
            if (_kickWarm == 0) _kickPanel = null;
        }

        private bool SameKickFixture(LiveMatch.Detail m) => _kickFixture.Home == m.home && _kickFixture.Away == m.away &&
            (_kickFixture.Date == null || m.date == null || _kickFixture.Date == m.date);

        private void EndKickFixture(LiveMatch.Detail finished = null)
        {
            StopKickWindow();
            if (_careerLoaded && finished != null)
            {
                // A late FT can arrive after the calendar advanced. Prefer the fixture's date.
                if (!DateTime.TryParseExact(finished.date ?? _kickFixture.Date, "yyyy-MM-dd",
                    CultureInfo.InvariantCulture, DateTimeStyles.None, out var day))
                    day = _kickDay != default ? _kickDay : LiveHub.GameDate?.Date ?? default;
                var data = LiveHub.LastSeasonData;
                _kickCompleted = (day, data?.SaveName ?? data?.Career, data?.CareerStart, data?.Club, data?.Season);
            }
            DropKick(KickPart.All, "match boundary", true);
            _kickFixture = default;
            _kickBound = _kickPlayed = false;
            _kickFailed = 0;
            _kickPeak = 0;
            _kickDay = default;
            _igHomeRaw = _igAwayRaw = null;
            _igHs = _igAs = -1;
            _igClubColorDone = false;
            _scorerHomeRaw = _scorerAwayRaw = _scorerMatchKey = null;
            _scorerHs = _scorerAs = -1;
            _scorerPendingGoal = false;
            _scorerNextLook = _ipNextLook = default;
            _ppKeyCached = _ppHomeRaw = _ppAwayRaw = null;
            _ppKickedOff = false;
            _ipClosedMatch = null;
            _ipClosedKinds.Clear();
        }

        private KickPart KickEnabled()
        {
            KickPart mask = 0;
            long now = Environment.TickCount64;
            if (_igOn && _goalRecovery.CanRun(now)) mask |= KickPart.Goal;
            if (_scorerOn && _scorerRecovery.CanRun(now) && !_infmNamed.Contains("scorerpreview")
                && !_infmNamed.Contains("scorerpreview-sparse")) mask |= KickPart.Scorer;
            if (_ppOn && !_ppBroken) mask |= KickPart.Pp;
            if (!_infoBroken && DeskEnabled) mask |= KickPart.Info;
            if (!_ipBroken && (_mcardOn || _noticeOn)) mask |= KickPart.Push;
            return mask;
        }

        private bool KickIdle(bool card) => _careerLoaded && !_disabled && !_open && !_ifAside
            && !_openWhenIdle && !_prefetching && _toastObject == null && _fmFlowState != "Processing"
            && !InFmOwnPanels && GameHasFocus() && (card || !_controller.GameBusy());

        // Called after switch polling, before any piece can render or enqueue work.
        private void TickKickBuild(DateTime now)
        {
            try { ScheduleKickBuild(now); }
            catch (Exception e)
            {
                StopKickWindow();
                _kickFailed = KickPart.All;
                try { DropKick(_kickWarm, "warm unavailable"); } catch (Exception) { }
                KickLog("skipped: " + e.Message);
            }
        }

        private void ScheduleKickBuild(DateTime now)
        {
            _kickWait = _kickTurn = 0;
            if (!_careerLoaded && _kickCompleted.Day != default)
            {
                _kickCompleted = default;
                if (HasFixturePushState) HideInFmPush("career unloaded");
            }
            if (!_kickBound && _kickWarm == 0 && !_igOn && !_scorerOn && !_ppOn && !DeskEnabled && !IsInFmPushChannelOn())
            {
                StopKickWindow();
                return;
            }
            if (_kickDraft != 0 && ((_kickDraft switch
                {
                    KickPart.Goal => _igSteps == null,
                    KickPart.Scorer => _scorerSteps == null,
                    KickPart.Info => _deskSteps == null,
                    _ => true
                })
                || (KickEnabled() & _kickDraft) == 0 || InFmOwnPanels))
                CancelKickDraft();
            var m = LiveMatch.MatchNow;
            bool card = m != null;
            if (card)
            {
                if (_kickBound && !SameKickFixture(m)) EndKickFixture();
                if (!_kickBound)
                {
                    _kickFixture = (m.date, m.home, m.away);
                    _kickBound = true;
                    _kickPoll = default; // verify parked hosts before the first live tick
                }
                else _kickFixture.Date ??= m.date;
                if (_kickPlayed) return;
            }
            else
            {
                var finished = LiveMatch.FullTimeNow;
                // A previous fixture's FT can overlap a gap in the next live card.
                if (!_careerLoaded || (finished != null && (!_kickBound || SameKickFixture(finished))))
                {
                    if (_kickBound || _kickWarm != 0) EndKickFixture(finished);
                    StopKickWindow();
                    return;
                }
                // CardNow can disappear at half time. Do not assign a new fixture or warm during that gap.
                if (_kickBound)
                {
                    if (now >= _kickPoll)
                    {
                        _kickPoll = now.AddSeconds(1);
                        if (LiveHub.GameDate is DateTime d && _kickFixture.Date != null &&
                            d.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture) != _kickFixture.Date &&
                            !_controller.GameBusy()) EndKickFixture();
                    }
                    _kickQuiet = default;
                    return;
                }
            }

            bool playing = card && (m.done || (int.TryParse(m.hs, out int hs) && hs > 0) ||
                (int.TryParse(m.@as, out int away) && away > 0) || IsHalfTimePeriod(m.period) || IsFullTimePeriod(m.period)
                || !IsPreKick(m.time) || !IsPreKick(LiveMatch.BoardClock(m.time, now, false)));
            if (_kickLast == default || now < _kickLast || (now - _kickLast).TotalSeconds > .5) StopKickWindow();
            _kickLast = now;
            if (!card && now < _kickPoll && _kickQuiet == default) return;
            bool poll = playing || now >= _kickPoll;
            if (poll)
            {
                _kickPoll = now.AddMilliseconds(200);
                var day = LiveHub.GameDate?.Date ?? default;
                if (_kickDraft != 0 && (_kickDraftStyle != KickStyleNow() || _kickDraftPanel != _sharedInFmSettings ||
                    (_kickDay != default && day != default && _kickDay != day) ||
                    (_kickDay != default && card && m.date != null &&
                     _kickDay.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) != m.date)))
                    CancelKickDraft();
                if (_kickWarm != 0 && (_kickPanel == null || _kickPanel != _sharedInFmSettings
                    || InFmOwnPanels || _kickStyle != KickStyleNow() ||
                    (_kickDay != default && day != default && _kickDay != day) ||
                    (_kickDay != default && card && m.date != null &&
                     _kickDay.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture) != m.date)))
                {
                    DropKick(_kickWarm, "warm settings changed");
                    _kickQuiet = default;
                }
                if (card) _kickDay = default; // the bound date and teams now own this tree
                else
                {
                    _kickDay = day;
                    // FullTimeNow expires after 75 s, but IsMatchDay may still refer to that
                    // fixture. Suppress only speculative menu work, never an actual new card.
                    if (_kickCompleted.Day != default)
                    {
                        var data = LiveHub.LastSeasonData;
                        if ((day != default && day != _kickCompleted.Day) ||
                            (data != null && _kickCompleted.Save != null &&
                                (data.SaveName ?? data.Career, data.CareerStart, data.Club, data.Season) !=
                                (_kickCompleted.Save, _kickCompleted.Start, _kickCompleted.Club, _kickCompleted.Season)))
                            _kickCompleted = default;
                        else { _kickQuiet = default; return; }
                    }
                    bool before = _fmmodalOn && _fmFlowState is "Tactics" or "SubmitTeam" or "Match" or "WarmUp";
                    if (!before && (day == default || !LiveHub.IsMatchDay(day)))
                    {
                        _kickQuiet = default;
                        return;
                    }
                }
            }

            KickPart available = KickEnabled();
            if ((_kickWarm & ~available) != 0) DropKick(_kickWarm & ~available, "warm off");
            // Normal switches can tear down a parked document between ticks.
            if (_igObject == null) _kickWarm &= ~KickPart.Goal;
            if (_scorerObject == null) _kickWarm &= ~KickPart.Scorer;
            if (_ppObject == null) _kickWarm &= ~KickPart.Pp;
            if (_infoObject == null) _kickWarm &= ~KickPart.Info;
            if (_ipObject == null) _kickWarm &= ~KickPart.Push;
            _kickReady &= _kickWarm;
            if (playing)
            {
                if (_hitchLab)
                    KickLog(FormattableString.Invariant($"live reuse {_kickReady}, resume {_kickWarm & ~_kickReady}, cold {available & ~_kickWarm}, idle peak {_kickPeak:0.000} ms"));
                ClearKickDraft(); // hand any unfinished iterator to the ordinary live builder
                _kickWarm = _kickReady = 0;
                _kickPanel = null;
                _kickPlayed = true;
                StopKickWindow();
                return;
            }
            if (!_careerLoaded || InFmOwnPanels) { StopKickWindow(); return; }
            var need = available & ~(_kickReady | _kickFailed);
            if (_igObject != null && _igSteps == null) need &= ~KickPart.Goal;
            if (_scorerObject != null && _scorerSteps == null) need &= ~KickPart.Scorer;
            if (_ppObject != null && _ppSteps == null) need &= ~KickPart.Pp;
            if (_infoObject != null && !Parked(KickPart.Info)) need &= ~KickPart.Info;
            if (_ipPendingAny || (_ipObject != null && !Parked(KickPart.Push))) need &= ~KickPart.Push;
            if (need == 0) { _kickQuiet = default; return; }
            _kickWait = need;
            var view = (_fmFlowState, _kickScreen, Screen.width, Screen.height, card);
            if (_kickView != view) { _kickView = view; _kickQuiet = default; }
            if (!KickIdle(card)) { _kickQuiet = default; return; }
            if (_kickQuiet == default) _kickQuiet = now;
            if ((now - _kickQuiet).TotalSeconds < 2 || unchecked((uint)(Time.frameCount - _kickFrame)) < 2u) return;
            if (_kickDraft != 0)
            {
                _kickTurn = _kickDraft;
                EnqueueBuild("warm", _kickAction ??= AdvanceKickBuild, true);
                return;
            }
            // Interleave long PP and push trees, so the short goal tree is not stuck behind them.
            for (int i = 0; i < 5; i++)
            {
                var part = (KickPart)(1 << ((_kickCursor + i) % 5));
                if ((need & part) == 0) continue;
                _kickTurn = part;
                EnqueueBuild("warm", _kickAction ??= AdvanceKickBuild, true);
                break;
            }
        }

        private bool _kickRunning;
        private void AdvanceKickBuild()
        {
            var part = _kickTurn;
            if (part == 0 || (KickEnabled() & part) == 0 || _kickQuiet == default ||
                !Plugin.PanelEnabled.Value || !KickIdle(_kickBound) || (LiveMatch.MatchNow != null) != _kickBound ||
                (!_kickBound && LiveMatch.FullTimeNow != null) || (part == KickPart.Push && _ipPendingAny)) return;
            _kickFrame = Time.frameCount;
            long t = Stopwatch.GetTimestamp();
            bool done = false;
            try
            {
                _kickRunning = true;
                if (_kickWarm == 0) _kickStyle = KickStyleNow();
                else if (_kickStyle != KickStyleNow() || _kickPanel == null || _kickPanel != _sharedInFmSettings)
                {
                    StopKickWindow();
                    return;
                }
                if (_kickDraft != 0 && (_kickDraftStyle != KickStyleNow() || _kickDraftPanel != _sharedInFmSettings))
                {
                    CancelKickDraft();
                    return;
                }
                // Always run the real iterator, including the first JIT of each builder.
                switch (part)
                {
                    case KickPart.Goal:
                        _kickCursor = 1;
                        BuildInFmGoalQueued();
                        if (_igObject == null)
                        {
                            if (_igSteps != null)
                            {
                                _kickDraft = part;
                                _kickDraftStyle = _kickStyle;
                                _kickDraftPanel = _sharedInFmSettings;
                            }
                            return;
                        }
                        ClearKickDraft();
                        done = _igSteps == null;
                        break;
                    case KickPart.Scorer:
                        _kickCursor = 2;
                        ComputeScorerDefaultPos(out _scorerBuildWantX, out _scorerBuildWantY);
                        BuildInFmScorerQueued();
                        if (_scorerObject == null)
                        {
                            if (_scorerSteps != null)
                            {
                                _kickDraft = part;
                                _kickDraftStyle = _kickStyle;
                                _kickDraftPanel = _sharedInFmSettings;
                            }
                            return;
                        }
                        ClearKickDraft();
                        done = _scorerSteps == null;
                        break;
                    case KickPart.Pp:
                        _kickCursor = 3;
                        BuildInFmPp();
                        if (_ppObject == null) return;
                        done = _ppSteps == null;
                        break;
                    case KickPart.Info:
                        _kickCursor = 0;
                        done = WarmInfoDesk();
                        if (_infoObject == null)
                        {
                            if (_deskSteps != null)
                            {
                                _kickDraft = part;
                                _kickDraftStyle = _kickStyle;
                                _kickDraftPanel = _sharedInFmSettings;
                            }
                            return;
                        }
                        ClearKickDraft();
                        break;
                    case KickPart.Push:
                        _kickCursor = 4;
                        int pending = _ipWanted;
                        for (int i = 0; i < IpSlotCount; ++i)
                            if (_ipSlots[i] == null) _ipWanted |= 1 << i;
                        BuildInFmPush();
                        if (_ipObject == null) { _ipWanted = pending; return; }
                        done = _ipSteps == null;
                        break;
                }
                _kickPanel = _sharedInFmSettings;
                if (_kickPanel == null) throw new InvalidOperationException("shared panel unavailable");
                _kickWarm |= part;
                if (done) _kickReady |= part;
            }
            catch (Exception ex)
            {
                _kickFailed |= part; // optional work never disables the live builder
                DropKick(part, "warm skipped");
                KickLog(part + " skipped: " + ex.Message);
            }
            finally
            {
                _kickRunning = false;
                // Font discovery is already sliced. An empty queue turn cancels a shared probe.
                // Re-request it on the next frame until the first real host exists.
                if (_hitchProbe != null) _kickFrame = unchecked(_kickFrame - 1);
                double ms = (Stopwatch.GetTimestamp() - t) * 1000d / Stopwatch.Frequency;
                _kickPeak = Math.Max(_kickPeak, ms);
                if (_hitchLab && (done || ms > 8d))
                    KickLog(FormattableString.Invariant($"{part} {(_sliceOp ?? "prepare")} {ms:0.000} ms frame {_kickFrame} ready={done}"));
            }
        }
    }
}
