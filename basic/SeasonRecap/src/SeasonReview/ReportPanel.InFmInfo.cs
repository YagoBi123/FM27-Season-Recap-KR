using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // One incrementally prepared document, three independently positioned pieces.
    // A single caption subtree is moved between the board and the solo holder.
    internal sealed partial class ReportPanel
    {
        internal static float ThinBtnClearRight() => 2f * Mathf.Max(24f, 20f / PpPanelScale()) + 10f;
        internal static float ThinBtnClearHeight() => Mathf.Max(26f, 20f / PpPanelScale() + 4f);
        private static readonly string[] DeskFields = { "xG", "점유율", "슈팅", "유효 슛" };
        private readonly LiveMatch.StatSnap[] _infoStatBuf = new LiveMatch.StatSnap[4];
        private GameObject _infoObject;
        private PanelSettings _infoSettings;
        private VisualElement _infoHolder, _infoCard, _boardHolder, _boardCard, _capHolder, _capCard;
        private InfoView _desk;
        private IEnumerator<(string Piece, string Op)> _deskSteps;
        private Action _deskBuild, _infoCloseAction, _boardCloseAction, _capCloseAction;
        private bool _infoBroken, _infoVisible, _infoHasStats, _infoHasTable, _deskPinned, _deskQuiet, _deskStripEnabled;
        private bool _boardVisible, _capVisible;
        private int _infoErrCount, _deskPeriod = 8;
        private string _infoBuiltPlace, _infoHomeRaw, _infoAwayRaw, _infoErrMatch, _deskMinute, _deskScore, _deskHs, _deskAs;
        private DateTime _infoNextData, _infoPageAt, _infoRetryAt, _deskNextPaint, _deskLostAt;
        private double _infoCreateMs = -1;
        private long _deskSerial = -1;
        // infm-fit-small-v1 (FM코리아 12-23 laptop · jacob "비율도 맞추고"): the readable floor was .92 real px per design px, so under 1080p the
        // board kept its pixel size and took a bigger share of FM (864p +15 %, 768p +29 %) and could not be made smaller. Floor = .8 (12.5 px text ≥ 10 real px).
        private static float DeskUnit => Mathf.Max(PpPx(1f), .8f / PpPanelScale());

        private void TickInFmInfo()
        {
            if (!_boardOn && (_boardMatch != null || _boardPageKey != null || _boardNote != null || _boardFlash != null))
                ResetBoardDeck();
            if (!DeskEnabled) { if (_infoObject != null || _deskSteps != null) HideInFmInfo("off"); return; }
            var now = DateTime.UtcNow;
            if (!CanRunInFmPiece("info", now, ref _infoBroken, ref _infoErrMatch, ref _infoErrCount, ref _infoRetryAt)) return;
            long start = Stopwatch.GetTimestamp();
            try
            {
                if (LiveMatch.CardNow is not { } raw)
                {
                    SetInfoVisible(false);
                    // Ignore a short gap in the live feed, e.g. the team-talk transition.
                    if (_deskLostAt == default) _deskLostAt = now;
                    if (!Parked(KickPart.Info) && !_kickRunning && (now - _deskLostAt).TotalSeconds > 10 &&
                        (_infoObject != null || _deskSteps != null)) HideInFmInfo("no match");
                    return;
                }
                _deskLostAt = default;
                if (_deskSerial != OverlayMatchSerial) ResetDeskSession();
                if (Parked(KickPart.Info)) { SetInfoVisible(false); return; }
                // half-fm-v1: at half-time the board stays while the page has sent 전반 요약. voice-d-v1: the 비서's half-time and closing words are heard too.
                _deskBreak = IsHalfTimePeriod(raw.Period) || IsFullTimePeriod(raw.Period); _deskHalf = HalfTimeBoard(raw.Period);
                if (_open || PanelWatch.TeamReport && !_deskBreak /* ht-show-v1: FM shows its report the whole break; once the period says so the pieces stand lower, clear of the score */ || _deskBreak && !_deskHalf && !(_deskCapSay != null && _deskCapUntil > now) || !_deskBreak && IsShootoutOrBreak(raw.Period, raw.Min))
                {
                    SetInfoVisible(false);
                    return;
                }
                string key = OverlayMatchKey;
                if (_desk != null && Mathf.Abs(_desk.Unit - DeskUnit) > .001f)
                    HideInFmInfo("screen");
                if (_desk == null || !_desk.Ready)
                {
                    EnqueueBuild("info", _deskBuild ??= BuildInFmInfo, true);
                    return;
                }
                if (_infoBuiltPlace != _infoPlace) RepositionDesk();
                SampleGoalAhead(now, Whole(raw.Hs), Whole(raw.As));
                // Visibility gates precede the time budget, including the first goal frame.
                if (_infoVisible && !StatsVisibleNow) SetStatsVisible(false);
                if (_boardVisible && !BoardVisibleNow) SetBoardVisible(false);
                if (_capVisible && !SoloVisibleNow) SetSoloVisible(false);
                if (_desk.CaptionShown && (!MayDrawCaption || now >= _deskCapUntil && !CapStands && !(_goalAhead && !SoloCaption))) ForceHideCaption();
                if (now >= _infoNextData && InFmTimeLeft())
                {
                    using (TimeHitch("info", "data"))
                    {
                        var safe = HoldForSpoiler(now, raw);
                        _infoNextData = now.AddSeconds(1);
                        RefreshInFmInfoData(safe, now);
                        _deskNextPaint = default;
                    }
                }
                if (_boardVisible) AnimateArtBoard(now);   // no writes once the card stands
                AnimateVoice(now);
                if (now >= _deskNextPaint && InFmTimeLeft())
                {
                    _deskNextPaint = now.AddMilliseconds(200);
                    using (TimeHitch("info", "patch")) PaintDesk(now);
                }
                if (_infoVisible) { KeepFromUnder(_infoCover, _mvInfo, _infoCard, key); KeepStatsClear(); }
                if (_infoVisible) _mvInfo.Tick(this, key, true, _infoCloseAction ??= () => SetStatsVisible(false));
                if (_boardVisible) _mvBoard.Tick(this, key, true, _boardCloseAction ??= () => SetBoardVisible(false));
                if (_capVisible) _mvCap.Tick(this, key, true, _capCloseAction ??= () => SetSoloVisible(false));
            }
            catch (Exception e)
            {
                OnInFmPieceError("info", e, now, ref _infoBroken, ref _infoErrMatch, ref _infoErrCount, ref _infoRetryAt);
                HideInFmInfo("error");
            }
            finally
            {
                if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.Info, Stopwatch.GetTimestamp() - start);
            }
        }

        private bool _deskBreak, _deskHalf;
        private bool HalfTimeBoard(string period)
        {
            // end-fm-v1 (PC 12-24 "정보판이 경기 뒤 80초 동안 안 나옴"): after the whistle the board stays for the page's 경기 결과 card, and only for that one
            bool over = IsFullTimePeriod(period);
            if (!over && !IsHalfTimePeriod(period) || !_boardOn || _deskQuiet) return false;
            for (int i = 0; i < _boardCount; i++) if (_boardCards[i].Scores != null && (!over || _boardCards[i].Key == "end")) return true;
            return false;
        }

        private void ResetDeskSession()
        {
            SetInfoVisible(false);
            _deskSerial = OverlayMatchSerial;
            _deskPinned = _infoHasStats = _infoHasTable = false;
            _infoNextData = _deskNextPaint = _infoPageAt = default;
            _infoHomeRaw = _infoAwayRaw = _deskMinute = _deskScore = _deskHs = _deskAs = null;
            ResetDeskPush();
            ResetBoardDeck();
        }

        private void RefreshInFmInfoData(
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c, DateTime now)
        {
            bool still = _goalAhead || GoalReplay;   // goal-beside-v1
            if (!still || _deskMinute == null) _deskMinute = DeskMinute(c.Min, c.Period);
            _deskQuiet = InFmCfg.GetBool("board", "gsq", false);
            _deskStripEnabled = InFmCfg.GetBool("board", "gstrip", true);
            _deskPeriod = Math.Clamp(InFmCfg.GetInt("board", "rot", 8), 4, 30);
            _boardTable = InFmCfg.GetBool("board", "table", true);
            if (!_boardOn || _deskQuiet) _boardStats = null;
            RepositionDesk();
            RefreshDeskLook(_desk);
            if (still && !_goalAhead && !InFmStatsHeld && _igOn && _igHs >= 0 && _igAs >= 0 && _deskHs != null && c.Home == _igHomeRaw && (Whole(_deskHs) != _igHs || Whole(_deskAs) != _igAs))
                TakeScore(ScoreText(_igHs), ScoreText(_igAs));   // the replay of a goal whose plate has been seen
            if ((!_infoOn && !_boardOn) || InFmStatsHeld || still) return;
            var m = LiveMatch.MatchNow;
            if (m == null) return;
            RefreshDeskClubs(_desk, m.hcol, m.acol, c.MineHome);
            SampleBoardFlow(m, c.MineHome); _sheetMine = c.MineHome;
            // The score is on the drawn cards too: with the strip off and pages from Yagobi it stood at the first one read (PC 12-23, 0:1 until the end).
            if (_deskHs != c.Hs || _deskAs != c.As || _deskScore == null) TakeScore(c.Hs, c.As);
            if (!_infoOn && _boardCount > 0) return;
            _desk.DataChanged |= _infoHomeRaw != c.Home || _infoAwayRaw != c.Away;
            _infoHomeRaw = c.Home;
            _infoAwayRaw = c.Away;
            // Read the same released match snapshot for the four fixed comparisons.
            // A legacy custom stat filter must not remove an entire comparison.
            bool hadStats = _infoHasStats;
            _infoHasStats = false;
            Read(0, LiveMatch.ReadStat(m.hStats, m.aStats, "ExpectedGoals", null, 2));
            Read(1, LiveMatch.ReadStat(m.hStats, m.aStats, "TotalPossession", "Possession", 0, true));
            Read(2, LiveMatch.ReadStat(m.hStats, m.aStats, "TotalShots", "Shots"));
            Read(3, LiveMatch.ReadStat(m.hStats, m.aStats, "ShotsOnTarget"));
            _desk.DataChanged |= hadStats != _infoHasStats;
            if (_boardOn && !_deskQuiet && _infoHasStats && _boardCount == 0 && (_desk.DataChanged || _boardStats == null))
                SampleBoardStats(c.MineHome);

            void TakeScore(string home, string away)
            {
                _deskHs = home;
                _deskAs = away;
                _deskScore = string.IsNullOrWhiteSpace(home) || string.IsNullOrWhiteSpace(away) ? "·" : home + " – " + away;
                _desk.DataChanged = true;
            }

            void Read(int index, LiveMatch.StatSnap next)
            {
                var old = _infoStatBuf[index];
                _infoHasStats |= next.Any;
                if (old.HasHome == next.HasHome && old.HasAway == next.HasAway && old.Home == next.Home &&
                    old.Away == next.Away && old.Percent == next.Percent && old.Decimals == next.Decimals) return;
                _infoStatBuf[index] = next;
                _desk.DataChanged = true;
            }
        }

        // one-minute-v1 (jacob 12-24: the same goal read 81′ here and 82′ in the chat): while the clock runs, 81:47 is the 82nd minute,
        // as on the goal scene, the scorer card and the chat. At a break the clock's own minute stays.
        private static string DeskMinute(string time, string period)
        {
            int colon = time?.IndexOf(':') ?? -1;
            if (colon > 0 && MatchEnd.Running(period) && time.AsSpan(colon + 1).Trim("' ′") is { Length: > 0 } sec && !sec.SequenceEqual("00"))
                return CardMinute(time.Trim('\'', '′', ' '), period);
            return FormatMinute(colon > 0 ? time.Substring(0, colon) : time);
        }

        private void PaintDesk(DateTime now)
        {
            var d = _desk;
            var sheet = StatsVisibleNow && _infoHasStats ? StepStatsSheet(d, now) : LineTurn.Wait;
            if (StatsVisibleNow && _infoHasStats && (sheet != LineTurn.Wait || d.SheetOn))
            {
                if (d.Minute != _deskMinute)
                {
                    d.Minute = _deskMinute;
                    d.Clock.Set(_deskMinute);
                    DeskShow(d.Clock.Box, !string.IsNullOrEmpty(_deskMinute));
                }
                if (d.StatsFold != _mvInfo.Folded)
                {
                    d.StatsFold = _mvInfo.Folded;
                    DeskShow(d.MetricPage, !_mvInfo.Folded);
                    d.DataChanged = true;
                }
                if ((d.DataChanged || !_infoVisible) && !_mvInfo.Folded && !d.SheetOn) PaintDeskStats(d);
                SetStatsVisible(true);
            }
            else SetStatsVisible(false);
            PaintBoardAndCaption(d, now);
            d.DataChanged = false;
        }

        private void PaintDeskStats(InfoView d)
        {
            d.Home.Set(DeskName(_infoHomeRaw, 7.5f));
            d.Away.Set(DeskName(_infoAwayRaw, 7.5f));
            d.Score.Set(_deskScore);
            for (int i = 0; i < 4; i++)
            {
                var s = _infoStatBuf[i];
                d.StatH[i].Set(StatSide(s, true));
                d.StatA[i].Set(StatSide(s, false));
                d.StatK[i].Set(DeskFields[i]);
                float split = s.Both && s.Home + s.Away > 0 ? (float)(100 * s.Home / (s.Home + s.Away)) : -1;
                if (split == d.Split[i]) continue;
                d.Split[i] = split;
                d.Rail[i].style.backgroundColor = split < 0 ? d.Look.Divider : d.AwayBar;
                d.Fill[i].style.width = new StyleLength(Length.Percent(Mathf.Clamp(split, 0f, 100f)));
            }
        }

        private static string StatSide(in LiveMatch.StatSnap s, bool home) =>
            (home ? s.HasHome : s.HasAway) ? FormatStatNumber(home ? s.Home : s.Away, s.Decimals, s.Percent) : "—";

        private static string FormatStatNumber(double v, byte decimals, bool percent)
        {
            if (decimals > 0) return v.ToString(decimals == 2 ? "0.00" : "0.0", CultureInfo.InvariantCulture);
            int n = (int)Math.Round(v);
            string s = n >= 0 ? ScoreText(n) : "-" + ScoreText(-n);
            return percent ? s + "%" : s;
        }

        private void SetInfoVisible(bool on)
        {
            if (on) return;
            SetStatsVisible(false);
            SetBoardVisible(false);
            SetSoloVisible(false);
        }

        private void SetStatsVisible(bool on)
        {
            if (_infoCard == null || _infoVisible == on) return;
            if (!on) _mvInfo.ClearHot();
            SoftShow(_infoCard, _infoVisible = on);
        }

        private void SetBoardVisible(bool on)
        {
            if (_boardCard == null || _boardVisible == on) return;
            if (!on)
            {
                StopBoard(_artBoard);
                if (_voice?.Bottom == false) StopVoiceTurn(_voice);
                _mvBoard.ClearHot();
            }
            SoftShow(_boardCard, _boardVisible = on);
        }

        private void SetSoloVisible(bool on)
        {
            if (_capCard == null || _capVisible == on) return;
            if (!on) { if (_voice?.Bottom == true) StopVoiceTurn(_voice); _mvCap.ClearHot(); }
            SoftShow(_capCard, _capVisible = on);
        }

        private void HideInFmInfo(string why)
        {
            _deskSteps?.Dispose();
            _deskSteps = null;
            ReleaseArtBoard(); ReleaseVoice(); FreeLine(ref _flashLine); _flashOn = false; FreeSheet(ref _infoSheet);
            _mvInfo.Detach();
            _mvBoard.Detach();
            _mvCap.Detach();
            try { if (_infoObject != null) UnityEngine.Object.Destroy(_infoObject); } catch (Exception) { }
            try { if (_infoSettings != null) UnityEngine.Object.Destroy(_infoSettings); } catch (Exception) { }
            if (_desk != null) { DropBandTexture(ref _desk.ConceptHead); DropBandTexture(ref _desk.ConceptBody); }
            _infoObject = null;
            _infoSettings = null;
            _desk = null;
            _infoHolder = _infoCard = null;
            _boardHolder = _boardCard = _capHolder = _capCard = null;
            _infoVisible = _boardVisible = _capVisible = false;
            _infoNextData = _deskNextPaint = default;
        }
    }
}
