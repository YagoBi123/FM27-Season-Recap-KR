using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // One match document. The five pages, event strip and assistant share a single
    // anchor and keep all their UI Toolkit nodes between deliveries.
    internal sealed partial class ReportPanel
    {
        internal static float ThinBtnClearRight() => 2f * Mathf.Max(24f, 20f / PpPanelScale()) + 10f;
        internal static float ThinBtnClearHeight() => Mathf.Max(26f, 20f / PpPanelScale() + 4f);
        private const int DeskStats = 0, DeskTable = 1, DeskFlow = 2, DeskOther = 3, DeskStory = 4;
        private static readonly string[] DeskTitles = { "경기 기록", "실시간 순위", "경기 흐름", "다른 경기", "이야기" };
        private static readonly string[] DeskTabs = { "기록", "순위", "흐름", "타구장", "이야기" };
        private static readonly string[] DeskFields = { "xG", "점유율", "슈팅", "유효 슛" };
        private readonly LiveMatch.StatSnap[] _infoStatBuf = new LiveMatch.StatSnap[4];
        private readonly LiveMatch.TableRowSnap[] _infoTblBuf = new LiveMatch.TableRowSnap[5];
        private GameObject _infoObject;
        private PanelSettings _infoSettings;
        private VisualElement _infoHolder, _infoCard;
        private InfoView _desk;
        private IEnumerator<(string Piece, string Op)> _deskSteps;
        private Action _deskBuild, _infoCloseAction;
        private bool _infoBroken, _infoVisible, _infoHasStats, _infoHasTable, _deskPinned, _deskQuiet, _deskStripEnabled;
        private int _infoErrCount, _infoPage, _deskPeriod, _deskTableCount, _deskAsk = -1;
        private string _infoBuiltPlace, _infoHomeRaw, _infoAwayRaw, _infoErrMatch, _deskMinute, _deskScore;
        private DateTime _infoNextData, _infoPageAt, _infoRetryAt, _deskNextPaint, _deskLostAt;
        private double _infoCreateMs = -1;
        private long _deskSerial = -1;
        private static float DeskUnit => Mathf.Max(PpPx(1f), .86f / PpPanelScale());

        private void TickInFmInfo()
        {
            if (!_infoOn && !_capOn) { if (_infoObject != null || _deskSteps != null) HideInFmInfo("off"); return; }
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
                if (_open || IsHalfTimePeriod(raw.Period) || IsFullTimePeriod(raw.Period) || IsShootoutOrBreak(raw.Period, raw.Min))
                {
                    SetInfoVisible(false);
                    return;
                }
                string key = OverlayMatchKey;
                if (_mvInfo.IsClosed(key)) { SetInfoVisible(false); return; }
                if (_desk != null && Mathf.Abs(_desk.Unit - DeskUnit) > .001f)
                    HideInFmInfo("screen");
                if (_desk == null || !_desk.Ready)
                {
                    EnqueueBuild("info", _deskBuild ??= BuildInFmInfo, true);
                    return;
                }
                if (_infoBuiltPlace != _infoPlace) RepositionDesk();
                if (!_mvInfo.HasCustomPos && ((IsInFmGoalShowing && _igPlace == _infoPlace) ||
                    (IsInFmScorerShowing && _scorerPlace == _infoPlace) || (_pkVisible && _infoPlace == "tc" && !_mvPk.HasCustomPos)))
                {
                    SetInfoVisible(false);
                    return;
                }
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
                if ((_deskAsk >= 0 || now >= _deskNextPaint) && InFmTimeLeft())
                {
                    _deskNextPaint = now.AddMilliseconds(200);
                    using (TimeHitch("info", "patch")) PaintDesk(now);
                }
                if (_infoVisible) _mvInfo.Tick(this, key, true, _infoCloseAction ??= () => SetInfoVisible(false));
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

        private void ResetDeskSession()
        {
            SetInfoVisible(false);
            _deskSerial = OverlayMatchSerial;
            _deskPinned = _infoHasStats = _infoHasTable = false;
            _deskAsk = -1;
            _infoPage = _deskTableCount = 0;
            _infoNextData = _deskNextPaint = _infoPageAt = default;
            _infoHomeRaw = _infoAwayRaw = _deskMinute = _deskScore = null;
            ResetDeskFlow();
            ResetDeskOther();
            ResetDeskPush();
        }

        private void RefreshInFmInfoData(
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c, DateTime now)
        {
            _deskMinute = DeskMinute(c.Min);
            _deskQuiet = InFmCfg.GetBool("info", "gsq", false);
            _deskStripEnabled = InFmCfg.GetBool("info", "gstrip", true);
            _deskPeriod = Math.Clamp(InFmCfg.GetInt("info", "rot", 8), 4, 30);
            RepositionDesk();
            RefreshDeskLook(_desk);
            if (!_infoOn || InFmStatsHeld || GoalReplay) return;
            var m = LiveMatch.MatchNow;
            if (m == null) return;
            RefreshDeskClubs(_desk, m.hcol, m.acol, c.MineHome);
            _infoHomeRaw = c.Home;
            _infoAwayRaw = c.Away;
            _deskScore = string.IsNullOrWhiteSpace(c.Hs) || string.IsNullOrWhiteSpace(c.As) ? "·" : c.Hs + " – " + c.As;
            // Read the same released match snapshot for the four fixed comparisons.
            // A legacy custom stat filter must not remove an entire comparison.
            _infoStatBuf[0] = LiveMatch.ReadStat(m.hStats, m.aStats, "ExpectedGoals", null, 2);
            _infoStatBuf[1] = LiveMatch.ReadStat(m.hStats, m.aStats, "TotalPossession", "Possession", 0, true);
            _infoStatBuf[2] = LiveMatch.ReadStat(m.hStats, m.aStats, "TotalShots", "Shots");
            _infoStatBuf[3] = LiveMatch.ReadStat(m.hStats, m.aStats, "ShotsOnTarget");
            _infoHasStats = false;
            foreach (var s in _infoStatBuf) _infoHasStats |= s.Any;
            _deskTableCount = InFmCfg.GetBool("info", "table", true) ? LiveMatch.CopyLiveTableWindow(_infoTblBuf) : 0;
            _infoHasTable = _deskTableCount > 0;
            SampleDeskFlow(FirstMinuteNumber(c.Min), c.MineHome);
            SampleDeskOther(now, m.comp);
            _desk.DataChanged = true;
        }

        private static string DeskMinute(string time)
        {
            int colon = time?.IndexOf(':') ?? -1;
            return FormatMinute(colon > 0 ? time.Substring(0, colon) : time);
        }

        private bool DeskAvailable(int page, DateTime now) => page switch
        {
            DeskStats => _infoHasStats,
            DeskTable => _infoHasTable,
            DeskFlow => _deskSpan > 0,
            DeskOther => _deskGames > 0,
            DeskStory => _deskStoryUntil > now,
            _ => false
        };

        private void InfoButtonsTick(DateTime now)
        {
            int page = _deskAsk;
            _deskAsk = -1;
            if (_deskQuiet || !DeskAvailable(page, now)) return;
            _deskPinned = _infoPage != page || !_deskPinned;
            _infoPage = page;
            _infoPageAt = now;
        }

        private int StepInFmInfoRotation(DateTime now)
        {
            if (!_infoOn) return -1;
            if (_deskQuiet)
            {
                _deskPinned = false;
                return _deskStoryMajor && DeskAvailable(DeskStory, now) ? DeskStory : -1;
            }
            bool available = DeskAvailable(_infoPage, now);
            if (!available) _deskPinned = false;
            if (_deskPinned) return _infoPage;
            if (_infoPageAt == default && available) _infoPageAt = now;
            // Event pages have a short deadline. Give them one turn immediately.
            if (_deskStoryNew && _deskStoryMajor && DeskAvailable(DeskStory, now))
            {
                _deskStoryNew = false;
                _infoPageAt = now;
                return _infoPage = DeskStory;
            }
            if (available && (now - _infoPageAt).TotalSeconds < _deskPeriod) return _infoPage;
            for (int i = 1; i <= DeskTabs.Length; i++)
            {
                int page = (_infoPage + i) % DeskTabs.Length;
                if (!DeskAvailable(page, now)) continue;
                _infoPageAt = now;
                return _infoPage = page;
            }
            return -1;
        }

        private void PaintDesk(DateTime now)
        {
            var d = _desk;
            if (_deskAsk >= 0) InfoButtonsTick(now);
            int page = StepInFmInfoRotation(now);
            string strip = _infoOn && _deskStripEnabled && !InFmStatsHeld
                ? (_deskStripUntil > now ? _deskStripText : _deskRivalUntil > now ? _deskRival : null) : null;
            bool cap = _capOn && now < _deskCapUntil && !IsInFmGoalShowing && !IsInFmScorerShowing;
            if (page < 0 && strip == null && !cap) { SetInfoVisible(false); return; }
            bool folded = _mvInfo.Folded;
            string heading = page >= 0 ? DeskTitles[page] : strip != null ? "경기 속보" : _deskCapTitle;
            bool pinned = _deskPinned && page >= 0;
            bool alone = cap && !folded && page < 0 && strip == null;
            int state = (page + 1) | (folded ? 8 : 0) | (strip != null ? 16 : 0) | (cap ? 32 : 0) | (_deskQuiet ? 64 : 0);
            if (state != d.State && alone != d.CapAlone) ApplyDeskCaptionMode(d, alone);
            if (d.Heading != heading || d.Minute != _deskMinute || d.Pinned != pinned)
            {
                d.Heading = heading; d.Minute = _deskMinute; d.Pinned = pinned;
                d.Clock.Set(_deskMinute);
                DeskShow(d.Clock.Box, !alone && !string.IsNullOrEmpty(_deskMinute));
                d.Title.Set(alone ? "" : heading + (pinned ? "   · 고정" : ""));
            }
            if (state != d.State)
            {
                d.State = state;
                DeskShow(d.MetricPage, !folded && page is DeskStats or DeskFlow);
                DeskShow(d.GridPage, !folded && page is DeskTable or DeskOther);
                DeskShow(d.NotePage, !folded && page == DeskStory);
                DeskShow(d.Tabs, !folded && !_deskQuiet && page >= 0);
                DeskShow(d.Strip.Box, !folded && strip != null);
                if (strip != null) d.Strip.Box.style.height = page < 0 && !cap
                    ? Mathf.Max(56 * d.Unit, d.Width / 4 - 32 * d.Unit) : 30 * d.Unit;
                DeskShow(d.Band, !folded && cap);
                d.DataChanged = true;
            }
            if (!folded)
            {
                if (d.DataChanged)
                {
                    if (page is DeskStats or DeskFlow) PaintDeskStats(d, page == DeskFlow);
                    if (page is DeskTable or DeskOther) PaintDeskGrid(d, page == DeskOther);
                    if (page == DeskStory) PaintDeskStory(d);
                    for (int i = 0; i < DeskTabs.Length; i++)
                    {
                        d.Tab[i].Tint(i == page ? d.Look.Accent : DeskAvailable(i, now) ? d.Look.Dim : d.Look.Muted);
                        d.Tab[i].Set(DeskTabs[i]);
                    }
                    d.DataChanged = false;
                }
                if (strip != null) d.Strip.Set(strip);
                if (cap) PaintDeskCaption(d, now);
            }
            SetInfoVisible(true);
        }

        private void PaintDeskStats(InfoView d, bool flow)
        {
            d.Home.Set(DeskName(_infoHomeRaw, 7.5f));
            d.Away.Set(DeskName(_infoAwayRaw, 7.5f));
            d.Score.Set(flow ? "최근 " + _deskSpan + "분" : _deskScore);
            for (int i = 0; i < 4; i++)
            {
                var s = (flow ? _deskFlowStats : _infoStatBuf)[i];
                d.StatH[i].Set(StatSide(s, true));
                d.StatA[i].Set(StatSide(s, false));
                d.StatK[i].Set(flow && i == 1 ? "점유율 · " + _deskFlowText : DeskFields[i]);
                float split = s.Both && s.Home + s.Away > 0 ? (float)(100 * s.Home / (s.Home + s.Away)) : -1;
                if (split == d.Split[i]) continue;
                d.Split[i] = split;
                d.Rail[i].style.backgroundColor = split < 0 ? d.Look.Divider : d.AwayBar;
                d.Fill[i].style.width = new StyleLength(Length.Percent(Mathf.Clamp(split, 0f, 100f)));
            }
        }

        private static readonly string[] DeskTableTitles = { "순", "", "팀", "경기", "득실", "승점" };
        private static readonly string[] DeskOtherTitles = { "시간", "순", "홈", "점수", "원정", "순" };
        private void PaintDeskGrid(InfoView d, bool games)
        {
            int count = games ? _deskGames : _deskTableCount;
            if (d.GridCount != count)
            {
                d.GridCount = count;
                d.GridPage.style.height = DeskGridHeight(d);
            }
            for (int i = 0; i < 6; i++)
            {
                bool show = i <= count;
                if (d.GridOn[i] != show) { d.GridOn[i] = show; DeskShow(d.Rows[i], show); }
                if (!show && d.GridGames == games) continue;
                bool mine = i > 0 && !games && _infoTblBuf[i - 1].Mine;
                if (d.Marked[i] != mine)
                {
                    d.Marked[i] = mine;
                    d.Rows[i].style.backgroundColor = mine ? d.Look.Cell : Color.clear;
                }
                for (int j = 0; j < 6; j++)
                {
                    var cell = d.Cell[i, j];
                    if (d.GridGames != games)
                    {
                        float w = (games ? DeskGameWidths : DeskTableWidths)[j];
                        cell.Box.style.width = w * d.Unit;
                        cell.Box.style.flexGrow = w == 0 ? 1 : 0;
                    }
                    if (!show) continue;
                    if (i == 0) { cell.Set((games ? DeskOtherTitles : DeskTableTitles)[j]); continue; }
                    if (games) { PaintDeskGame(cell, i - 1, j); continue; }
                    var r = _infoTblBuf[i - 1];
                    cell.Set(j switch
                    {
                        0 => ScoreText(r.Pos), 1 => r.Arrow > 0 ? "▲" : r.Arrow < 0 ? "▼" : "",
                        2 => DeskName(r.Team, 8.7f), 3 => ScoreText(r.Played),
                        4 => r.Gd.ToString("+0;-0;0", CultureInfo.InvariantCulture), _ => ScoreText(r.Points)
                    });
                    cell.Tint(j == 1 ? r.Arrow < 0 ? d.Look.CancelEdge : d.Look.Accent : mine ? d.Look.Accent : j is 3 or 4 ? d.Look.Dim : d.Look.Text);
                }
            }
            d.GridGames = games;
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
            if (_infoCard == null || _infoVisible == on) return;
            if (!on) _mvInfo.ClearHot();
            _infoVisible = on;
            DeskShow(_infoCard, on);
        }

        private void HideInFmInfo(string why)
        {
            _deskSteps?.Dispose();
            _deskSteps = null;
            _mvInfo.Detach();
            try { if (_infoObject != null) UnityEngine.Object.Destroy(_infoObject); } catch (Exception) { }
            try { if (_infoSettings != null) UnityEngine.Object.Destroy(_infoSettings); } catch (Exception) { }
            _infoObject = null;
            _infoSettings = null;
            _desk = null;
            _infoHolder = _infoCard = null;
            _infoVisible = false;
            _deskAsk = -1;
            _infoNextData = _deskNextPaint = default;
        }
    }
}
