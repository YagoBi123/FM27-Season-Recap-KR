using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Threading.Tasks;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;
namespace SeasonReview {
    /// <summary>infm-ftdesk-v1 (LAB, default OFF, switch 'ft'): option A '리그 데스크' full-time card inside FM27.</summary>
    internal sealed partial class ReportPanel {
        private const float FtTopY = 150f, FtCardW = 564f, FtCardH = 352f, FtLeftW = 272f;
        internal static float FtCardWidth => Mathf.Max(FtCardW, (12f / PpPanelScale()) * 35.5f);
        private const double FtHoldSeconds = 600.0;
        private const int FtTblRows = 6, FtOthRows = 6, FtFormBoxes = 5, FtOthLeagueRows = 4;
        internal static volatile bool InFmFtWanted;
        /// <summary>Fable FIX-1 (c82417e3): the live read asks the board context values (cup/PO/aggregate/colours) only while our in-FM bar is on.</summary>
        internal static volatile bool InFmBoardWanted;
        private GameObject _ftObject;
        private PanelSettings _ftSettings;
        private VisualElement _ftHolder, _ftCard, _ftBody, _ftTabRow, _ftDeskPane, _ftPassPane;
        private VisualElement _ftTblSec, _ftOthSec, _ftMomFaceBox, _ftMomFace, _ftChipsBox, _ftChipRow1, _ftFormRow;
        private Label _ftResBadge, _ftHomeLbl, _ftHsLbl, _ftDashLbl, _ftAsLbl, _ftAwayLbl, _ftPkLbl, _ftCompLbl;
        private Label _ftTabDeskLbl, _ftTabPassLbl, _ftLeftTitle, _ftLeftMeta, _ftTblFoot, _ftOthEmptyLbl, _ftOthHdr;
        private Label _ftMomName, _ftMomVal, _ftMomLine, _ftMomInit, _ftMomWaitLbl;
        private readonly Label[] _ftChips = new Label[3];
        private Label _ftFormWaitLbl, _ftFormLeadLbl, _ftFormTailLbl, _ftNextLeftLbl, _ftNextRightLbl, _ftSecTagLbl, _ftSecBodyLbl;
        private readonly Label[] _ftFormCells = new Label[FtFormBoxes];
        private readonly char[] _ftRecentBuf = new char[32], _ftBox5Buf = new char[FtFormBoxes];
        internal readonly struct FtGoalRow { public readonly string Main, Assist; public FtGoalRow(string m, string a) { Main = m; Assist = a; } }
        private readonly VisualElement[] _ftOthRows = new VisualElement[FtOthRows];
        private readonly Label[] _ftOthHome = new Label[FtOthRows], _ftOthScore = new Label[FtOthRows], _ftOthAway = new Label[FtOthRows], _ftOthPk = new Label[FtOthRows];
        private readonly (string Home, string Hs, string As, string Away, bool Done)[] _ftOthBuf = new (string, string, string, string, bool)[FtOthRows];
        private readonly VisualElement[] _ftTblRowEls = new VisualElement[FtTblRows], _ftTblDots = new VisualElement[FtTblRows];
        private readonly Label[] _ftTblPos = new Label[FtTblRows], _ftTblTeam = new Label[FtTblRows], _ftTblDelta = new Label[FtTblRows];
        private readonly Label[] _ftTblPl = new Label[FtTblRows], _ftTblGd = new Label[FtTblRows], _ftTblPts = new Label[FtTblRows];
        private readonly LiveMatch.TableRowSnap[] _ftTblBuf = new LiveMatch.TableRowSnap[FtTblRows];
        private readonly Dictionary<Label, string> _ftCache = new();
        private readonly List<(string Key, ArtworkImage Img, Task<ArtworkPixels> Task)> _ftFaceLoads = new(2);
        private Button _ftClose;
        private Il2CppSystem.Action _ftCloseHandler;
        private readonly List<object> _ftHover = new();
        private bool _ftHot, _ftLmbWasDown, _ftDismissAsk, _ftOn, _ftBroken, _ftActive, _ftTblLogged, _ftPkLogged;
        private int _ftTabIdx;
        private DateTime _ftNextLook = DateTime.MinValue, _ftShownAt = DateTime.MinValue, _ftLogAt = DateTime.MinValue;
        private string _ftShownKey, _ftQueuedFace;
        private DateTime? _ftShownDay;
        private long _ftTicks, _ftTicksMax, _ftFrames, _ftUpdates, _ftShownFrames;
        private double _ftCreateMs = -1;
        private static readonly Color[] FtClubDotPalette = {
            new(0.24f, 0.52f, 0.88f, 1f), new(0.84f, 0.25f, 0.30f, 1f), new(0.32f, 0.72f, 0.88f, 1f),
            new(0.88f, 0.56f, 0.20f, 1f), new(0.26f, 0.68f, 0.46f, 1f), new(0.58f, 0.42f, 0.84f, 1f),
        };
        private float FtCardMinHeight() => Mathf.Max(FtCardH, (12f / PpPanelScale()) * 22.2f);
        // ft-leave-v1 (jacob 19:41 '끝나고 넘어가면 리그데스크도 없어지게 · 밖 화면까지 나왔는데도 팝업'): the card closes once
        // FM's match screen (MatchPlaybackController) is gone. Needs one sighting after the card showed, then two misses 2 s apart;
        // the find runs at most every 2 s and only while the card is up.
        private DateTime _ftLeaveNext = DateTime.MinValue; private bool _ftLeaveSeen, _ftLeaveBroken; private int _ftLeaveMiss;
        private FM.Match.MatchPlaybackController _ftLeaveCtl;
        private bool FtLeftMatchScreen(DateTime now) {
            if (_ftLeaveBroken || now < _ftLeaveNext) return false;
            _ftLeaveNext = now.AddSeconds(2);
            try {
                var ctl = _ftLeaveCtl;
                bool alive = !(ctl is null) && !ctl.WasCollected && ctl != null && ctl.isActiveAndEnabled;
                if (!alive) { ctl = _ftLeaveCtl = UnityEngine.Object.FindObjectOfType<FM.Match.MatchPlaybackController>(); alive = ctl != null && ctl.isActiveAndEnabled; }
                if (alive) { _ftLeaveSeen = true; _ftLeaveMiss = 0; return false; }
                _ftLeaveCtl = null;
                ++_ftLeaveMiss;
                if (!_ftLeaveSeen && _ftLeaveMiss >= 5) _ftLeaveNext = DateTime.MaxValue;   // Fable: never seen → stop looking for this card
                return _ftLeaveSeen && _ftLeaveMiss >= 2;
            } catch (Exception e) {
                _ftLeaveBroken = true;
                try { Plugin.L.LogInfo("In-FM ft (lab): leave check off (" + e.GetType().Name + ")."); } catch (Exception) { }
                return false;
            }
        }

        private void TickInFmFt() {
            if (_ftBroken) return;
            if (!_ftOn) { if (_ftObject != null) HideInFmFt("off"); return; }
            var now = DateTime.UtcNow; long t0 = Stopwatch.GetTimestamp();
            try {
                _ftFrames++; PollFtFaceLoads();
                if (_ftDismissAsk) { _ftDismissAsk = false; Plugin.L.LogInfo("In-FM ft (lab): closed by × (click)."); DismissInFmFt(); }
                else if (_ftActive && (_ftHot || _ftLmbWasDown)) {
                    bool lmb = IsDown(VkLButton) && GameHasFocus();
                    if (_ftHot && _ftLmbWasDown && !lmb) { _ftHot = _ftLmbWasDown = false; Plugin.L.LogInfo("In-FM ft (lab): closed by × (pointer up)."); DismissInFmFt(); }
                    else _ftLmbWasDown = lmb;
                }
                if (!_moveBroken && _ftActive) _mvFt.Tick(this, _ftShownKey, _ftActive, DismissInFmFt);
                if (_open) { if (_ftActive) { Plugin.L.LogInfo("In-FM ft (lab): closed (recap panel open)."); DismissInFmFt(); } return; }
                if (_ftActive) {
                    if ((now - _ftShownAt).TotalSeconds >= (InFmCfg.HasJson ? (InFmCfg.GetInt("ft", "auto", 600) <= 0 ? 86400.0 : InFmCfg.GetInt("ft", "auto", 600)) : FtHoldSeconds)) { Plugin.L.LogInfo("In-FM ft (lab): closed (10 min)."); DismissInFmFt(); return; }
                    var gd = LiveHub.GameDate; var mn = LiveMatch.MatchNow;
                    string why = gd.HasValue && _ftShownDay.HasValue && gd.Value.Date != _ftShownDay.Value.Date ? "date change"
                        : mn != null && ((mn.date ?? "") + "|" + (mn.home ?? "") + "|" + (mn.away ?? "")) != _ftShownKey && !mn.done ? "new match" : null;
                    // ft-leave-v2 (jacob 20:25 '지금도 리그데스크 안꺼진다'): FM keeps MatchPlaybackController alive after leaving, so the
                    // find never missed. FM's own flags (IsDuringMatch / IsViewingMatch both False after the card showed) close it.
                    if (why == null && SeasonController.MatchScreenOffAt > _ftShownAt.AddSeconds(3)) why = "left the match (FM flags)";
                    if (why == null && FtLeftMatchScreen(now)) why = "left the match screen";
                    if (why != null) { Plugin.L.LogInfo("In-FM ft (lab): closed (" + why + ")."); DismissInFmFt(); return; }
                    _ftShownFrames++;
                }
                if (now < _ftNextLook) return; _ftNextLook = now.AddMilliseconds(500); var ft = LiveMatch.FullTimeNow;
                // FullTimeNow ages out after 75 s. An open card may still receive its own map later.
                // Keep only the tab controls live. Never reopen a dismissed card or extend its lifetime.
                if (ft == null) {
                    if (_ftActive && _ftObject != null) {
                        SyncFtMapTabs(_igLook.ResolveClubEdge(TryGetOurClubColor()));
                        if (_ftOthSec != null && _ftOthSec.style.display == DisplayStyle.Flex) SyncFtCupFonts();
                    }
                    return;
                }
                if (ft.replay == "True" || !IsMatchFinished(ft.done, ft.period, ft.time)) return;
                if (_ifDelay > 0 && _ifDelay <= 30 && _igSeenAt != DateTime.MinValue && (now - _igSeenAt).TotalSeconds < _ifDelay) return;
                string key = (ft.date ?? "") + "|" + (ft.home ?? "") + "|" + (ft.away ?? "");
                if (!_moveBroken && _mvFt.IsClosed(key)) return;
                if (!_ftActive) {
                    if (key == _ftShownKey) return; if (_ftObject == null) { _ftNextLook = default; EnqueueBuild("ft", BuildInFmFt, true); return; }   /* buildspike-v1 */ _ftShownKey = key; _ftShownAt = now; _ftActive = true; _ftLeaveSeen = false; _ftLeaveMiss = 0; _ftLeaveNext = now.AddSeconds(3); _ftTblLogged = _ftPkLogged = false; _ftShownDay = LiveHub.GameDate;
                    _ftQueuedFace = null; _ftTabIdx = 0;
                    ApplyFtFoldState(!_moveBroken && _mvFt.Folded); SetFtDisplay(_ftCard, true);
                    Plugin.L.LogInfo($"In-FM ft (lab): shown for {ft.home} {ft.hs}-{ft.@as} {ft.away} ({PassMap.Diag})."); }
                if (key == _ftShownKey && _ftObject != null) PopulateInFmFt(ft);
            }
            catch (Exception e) {
                _ftBroken = true;
                try { Plugin.L.LogWarning("In-FM ft (lab) switched off for this session after an error: " + e.Message); } catch (Exception) { }
                HideInFmFt("error");
            }
            finally {
                try
                {
                    long spent = Stopwatch.GetTimestamp() - t0;
                    if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.Ft, spent);
                    _ftTicks += spent;
                    if (spent > _ftTicksMax) _ftTicksMax = spent;
                    LogInFmFtMinute(now);
                }
                catch (Exception) { } } }
        private void PollFtFaceLoads() {
            for (int i = _ftFaceLoads.Count - 1; i >= 0; i--) {
                var job = _ftFaceLoads[i];
                if (!job.Task.IsCompleted) continue; _ftFaceLoads.RemoveAt(i);
                if (!job.Task.IsCompletedSuccessfully || job.Task.Result == null) continue; var tex = UploadPicture(job.Img, job.Task.Result, null);
                if (tex == null) continue; _scorerFaces[job.Key] = tex; _ftNextLook = DateTime.MinValue;
            }
        }
        private void ApplyFtFoldState(bool folded) {
            SetFtDisplay(_ftBody, !folded);
            if (_ftCard != null) _ftCard.style.minHeight = new StyleLength(folded ? 0f : FtCardMinHeight());
        }
        private void SyncFtMapTabs(Color edge) {
            bool hasPm = PassMap.TryGet(out var map) && map.Key == _ftShownKey;
            SetFtDisplay(_ftTabPassLbl, hasPm); SetFtDisplay(_ftTabRow, true);
            if (!hasPm) _ftTabIdx = 0;
            SetFtDisplay(_ftDeskPane, _ftTabIdx == 0); SetFtDisplay(_ftPassPane, hasPm && _ftTabIdx == 1);
            if (hasPm) TickFtPassPane(_igLook, edge);
        }
        private void PopulateInFmFt(LiveMatch.Detail d) {
            var look = _igLook; var sd = LiveHub.LastSeasonData; Color edge = look.ResolveClubEdge(TryGetOurClubColor()), opp = OppClubRing(look);
            Color win = look.Light ? new Color(0.11f, 0.48f, 0.27f, 1f) : new Color(0.32f, 0.86f, 0.54f, 1f);
            Color amberInk = new Color(0.08f, 0.06f, 0.04f, 1f); _ftCard.style.borderLeftColor = new StyleColor(edge); int hs = Whole(d.hs), @as = Whole(d.@as);
            ResolveFtOutcome(d, hs, @as, out int tone, out string resTxt, out string pkTxt);
            if (!_ftPkLogged && hs == @as) { _ftPkLogged = true; Plugin.L.LogInfo($"In-FM ft (lab): level score, period '{d.period}', score text '{d.mscore}', won h {d.homeWon} a {d.awayWon} → '{resTxt}{pkTxt}'."); }
            string badgeTxt = resTxt == "승 (승부차기)" ? "승부차기 승" : resTxt == "패 (승부차기)" ? "승부차기 패" : resTxt;
            if (tone > 0) { _ftResBadge.style.backgroundColor = new StyleColor(look.Accent); _ftResBadge.style.color = new StyleColor(amberInk); }
            else if (tone < 0) { _ftResBadge.style.backgroundColor = new StyleColor(new Color(look.CancelEdge.r, look.CancelEdge.g, look.CancelEdge.b, 0.24f)); _ftResBadge.style.color = new StyleColor(look.CancelEdge); }
            else { _ftResBadge.style.backgroundColor = new StyleColor(look.CloseBg); _ftResBadge.style.color = new StyleColor(look.Dim); }
            SetFtText(_ftResBadge, badgeTxt); SetFtText(_ftHomeLbl, ShortClub(d.home)); SetFtText(_ftHsLbl, ScoreText(hs)); SetFtText(_ftDashLbl, " – ");
            SetFtText(_ftAsLbl, ScoreText(@as)); SetFtText(_ftAwayLbl, ShortClub(d.away)); _ftHsLbl.style.color = new StyleColor(d.mineHome ? look.Accent : look.Text);
            _ftAsLbl.style.color = new StyleColor(!d.mineHome ? look.Accent : look.Text); string pkClean = pkTxt.Trim().Replace("(PK ", "(");
            SetFtText(_ftPkLbl, pkClean); SetFtDisplay(_ftPkLbl, pkClean.Length > 0); SyncFtMapTabs(edge);
            int tn = LiveMatch.CopyFtTable(d, _ftTblBuf, out int kickPos, out int nowPos); bool isLeague = tn > 0;
            int on2 = LiveMatch.CopyFtOthers(d, _ftOthBuf); if (isLeague) on2 = Math.Min(on2, FtOthLeagueRows); /* ft-desk-v2: league day shows other grounds under the table */ int ourPlayed = 0, ourPts = 0;
            if (isLeague)
                for (int i = 0; i < tn; i++) if (_ftTblBuf[i].Mine) { ourPlayed = _ftTblBuf[i].Played; ourPts = _ftTblBuf[i].Points; break; }
            string comp = string.IsNullOrWhiteSpace(d.comp) ? "" : ShortFtComp(d.comp.Trim()); string stage = string.IsNullOrWhiteSpace(d.stage) ? "" : d.stage.Trim();
            string roundPart = stage.Length > 0 && !string.Equals(stage, comp, StringComparison.OrdinalIgnoreCase) ? stage
                : (isLeague && ourPlayed > 0 ? ScoreText(ourPlayed) + "R" : "");
            string compMeta = comp.Length > 0 && roundPart.Length > 0 ? comp + " · " + roundPart : comp + roundPart;
            SetFtText(_ftCompLbl, compMeta); SetFtDisplay(_ftCompLbl, compMeta.Length > 0);
            if (!_ftTblLogged) {
                _ftTblLogged = true;
                Plugin.L.LogInfo($"In-FM ft (lab): ftdesk-v1 table rows {tn}, kick-off {kickPos}, now {nowPos}, cup others {on2}, comp '{compMeta}', {LiveMatch.FtScoresDiag}.");
                try { Plugin.L.LogInfo("In-FM ft (lab): [inc-diag] h: " + IncDiag(d.hInc) + " | a: " + IncDiag(d.aInc) + " | scorers '" + (d.scorers ?? "") + "'."); } catch (Exception) { }
            }
            SetFtDisplay(_ftTblSec, isLeague); SetFtDisplay(_ftOthSec, !isLeague || on2 > 0); SetFtDisplay(_ftOthHdr, isLeague && on2 > 0);
            _ftTblSec.style.flexGrow = new StyleFloat(isLeague && on2 > 0 ? 0f : 1f);
            if (isLeague) {
                SetFtText(_ftLeftTitle, "리그 순위"); int diff = kickPos > 0 && nowPos > 0 ? kickPos - nowPos : 0;
                string meta = kickPos > 0 && nowPos > 0
                    ? (diff == 0 ? $"킥오프 {ScoreText(nowPos)}위 유지" : $"킥오프 {ScoreText(kickPos)}위 → {ScoreText(nowPos)}위")
                    : (nowPos > 0 ? $"현재 {ScoreText(nowPos)}위" : "");
                SetFtText(_ftLeftMeta, meta); _ftLeftMeta.style.color = new StyleColor(diff > 0 ? look.Accent : diff < 0 ? look.CancelEdge : look.Dim);
                string oppName = d.mineHome ? d.away : d.home;
                for (int i = 0; i < FtTblRows; i++) {
                    bool on = i < tn; SetFtDisplay(_ftTblRowEls[i], on);
                    if (!on) continue; var r = _ftTblBuf[i]; SetFtText(_ftTblPos[i], ScoreText(r.Pos)); _ftTblPos[i].style.color = new StyleColor(r.Mine ? look.Accent : look.Dim);
                    _ftTblDots[i].style.backgroundColor = new StyleColor(r.Mine ? edge : PickFtClubDotColor(r.Team, oppName, opp));
                    SetFtText(_ftTblTeam[i], ShortClub(r.Team)); _ftTblTeam[i].style.color = new StyleColor(r.Mine ? Color.white : look.Text);
                    Try(() => _ftTblTeam[i].style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(r.Mine ? FontStyle.Bold : FontStyle.Normal));
                    int rowDelta = r.Mine ? diff : r.Arrow;
                    if (!r.Mine && rowDelta == 0 && diff != 0) {
                        if (diff > 0 && r.Pos > nowPos && r.Pos <= kickPos) rowDelta = -1;
                        else if (diff < 0 && r.Pos < nowPos && r.Pos >= kickPos) rowDelta = 1;
                    }
                    string dTxt = rowDelta > 0 ? "▲" + ScoreText(rowDelta) : rowDelta < 0 ? "▼" + ScoreText(-rowDelta) : "";
                    SetFtText(_ftTblDelta[i], dTxt); SetFtDisplay(_ftTblDelta[i], dTxt.Length > 0);
                    if (dTxt.Length > 0) _ftTblDelta[i].style.color = new StyleColor(rowDelta > 0 ? win : look.CancelEdge);
                    SetFtText(_ftTblPl[i], ScoreText(r.Played)); SetFtText(_ftTblGd[i], (r.Gd > 0 ? "+" : "") + ScoreText(r.Gd));
                    SetFtText(_ftTblPts[i], ScoreText(r.Points)); _ftTblPts[i].style.color = new StyleColor(r.Mine ? Color.white : look.Text);
                    Color rowBg = r.Mine ? Color.Lerp(new Color(look.Bg.r, look.Bg.g, look.Bg.b, 1f), new Color(edge.r, edge.g, edge.b, 1f), 0.22f) : new Color(0f, 0f, 0f, 0f);
                    _ftTblRowEls[i].style.backgroundColor = new StyleColor(rowBg); _ftTblRowEls[i].style.borderLeftWidth = new StyleFloat(r.Mine ? 2.5f : 0f);
                    _ftTblRowEls[i].style.borderLeftColor = new StyleColor(edge);
                }
                string zoneFoot = BuildFtZoneLine(sd, _ftTblBuf, tn, nowPos, ourPts, d.comp); SetFtText(_ftTblFoot, zoneFoot); SetFtDisplay(_ftTblFoot, zoneFoot.Length > 0);
            }
            else {
                SetFtText(_ftLeftTitle, "같은 날 다른 결과"); SetFtText(_ftLeftMeta, roundPart.Length > 0 ? roundPart : comp);
                _ftLeftMeta.style.color = new StyleColor(look.Dim); SetFtDisplay(_ftOthEmptyLbl, on2 == 0);
                if (on2 == 0) SetFtText(_ftOthEmptyLbl, "같은 날 다른 컵 결과 없음");
            }
            if (!isLeague || on2 > 0) {
                if (isLeague) SetFtDisplay(_ftOthEmptyLbl, false);
                if (on2 > 0) SyncFtCupFonts();
                for (int i = 0; i < FtOthRows; i++) {
                    bool on = i < on2; SetFtDisplay(_ftOthRows[i], on);
                    if (!on) continue; var o = _ftOthBuf[i]; FormatCupOtherScore(o.Hs, o.As, out string mainSc, out string pkNote);
                    SetFtText(_ftOthHome[i], ShortClub(o.Home)); SetFtText(_ftOthScore[i], mainSc); SetFtText(_ftOthAway[i], ShortClub(o.Away));
                    _ftOthScore[i].style.color = new StyleColor(o.Done ? look.Text : look.Dim); SetFtText(_ftOthPk[i], pkNote); SetFtDisplay(_ftOthPk[i], pkNote.Length > 0);
                }
            }
            var ourMen = d.mineHome ? d.hMen : d.aMen; PickFtTop3(ourMen, out var m1, out _, out _); string momRaw = !string.IsNullOrWhiteSpace(d.potm) ? d.potm.Trim() : m1?.name ?? "";
            var momMan = FindMan(d.hMen, momRaw) ?? FindMan(d.aMen, momRaw); bool momOurs = momMan == null || FindMan(ourMen, momRaw) != null;
            double? momR = d.potmRating ?? momMan?.rating ?? m1?.rating; bool alreadyInSd = IsMatchInSeasonData(sd, d);
            if (momRaw.Length > 0) {
                SetFtText(_ftMomName, FtDeskPersonName(momRaw)); bool hasMomR = momR is double mr && mr > 0; SetFtDisplay(_ftMomVal, hasMomR);
                SetFtText(_ftMomVal, hasMomR ? ((double)momR).ToString("0.0", CultureInfo.InvariantCulture) : "");
                if (hasMomR) {
                    byte mt = RatingColorTier((float)(momR ?? 0)); _ftMomVal.style.backgroundColor = new StyleColor(RatingPillBg(mt));
                    _ftMomVal.style.color = new StyleColor(mt == 0 ? look.Dim : Color.white);
                }
                string momLine = BuildFtDeskMomLine(d, momMan, momRaw, hs, @as);
                if (momLine.Length == 0 && !momOurs) momLine = ShortClub(d.mineHome ? d.away : d.home) + " · 오늘의 선수";
                SetFtText(_ftMomLine, momLine); SetFtDisplay(_ftMomLine, momLine.Length > 0); EnsureFtMomFaceQueued(momRaw);
                BindFtFace(_ftMomFaceBox, _ftMomFace, _ftMomInit, momRaw, momOurs ? edge : opp);
            }
            else {
                SetFtText(_ftMomName, "집계 중"); SetFtDisplay(_ftMomVal, false); SetFtDisplay(_ftMomLine, false); BindFtFace(_ftMomFaceBox, _ftMomFace, _ftMomInit, "?", edge);
            }
            if (sd == null) {
                SetFtDisplay(_ftChipsBox, false); SetFtDisplay(_ftMomWaitLbl, true); SetFtText(_ftMomWaitLbl, "시즌 데이터 기다리는 중");
            }
            else {
                SetFtDisplay(_ftMomWaitLbl, false); BuildFtMomChips(sd, d, momRaw, momMan, momOurs, alreadyInSd, out string c0, out string c1, out string c2);
                SetFtText(_ftChips[0], c0); SetFtDisplay(_ftChips[0], c0.Length > 0); SetFtText(_ftChips[1], c1); SetFtDisplay(_ftChips[1], c1.Length > 0);
                SetFtDisplay(_ftChipRow1, c0.Length > 0 || c1.Length > 0); SetFtText(_ftChips[2], c2); SetFtDisplay(_ftChips[2], c2.Length > 0);
                SetFtDisplay(_ftChipsBox, c0.Length > 0 || c1.Length > 0 || c2.Length > 0);
            }
            if (sd == null || sd.Matches == null) {
                SetFtDisplay(_ftFormRow, false); SetFtDisplay(_ftFormWaitLbl, true); SetFtText(_ftFormWaitLbl, "시즌 데이터 기다리는 중");
            }
            else {
                SetFtDisplay(_ftFormWaitLbl, false); SetFtDisplay(_ftFormRow, true); PopulateFtForm(sd, tone, alreadyInSd, look, win);
            }
            PopulateFtNextStrip(sd, d, _ftTblBuf, tn, out int nextDays);
            SetFtText(_ftSecBodyLbl, BuildFtSecretaryLine(sd, d, isLeague, _ftTblBuf, tn, kickPos, nowPos, ourPts, tone, badgeTxt, compMeta, alreadyInSd, nextDays));
        }
        private void EnsureFtMomFaceQueued(string name) {
            string k = (name ?? "").Trim();
            if (k.Length == 0 || k == _ftQueuedFace || _scorerFaces.ContainsKey(k) || _scorerFaces.ContainsKey(ShortPerson(k))) return; _ftQueuedFace = k;
            if (LiveHub.FaceByName(k) is not { } img) return;
            if (_textures.TryGetValue(img, out var cached) && cached != null) { _scorerFaces[k] = cached; return; }
            _ftFaceLoads.Add((k, img, Task.Run(() => {
                try { using (DiskWrites.Forbid(PanelRead.Reason)) { if (img.Bytes == null) return null; Plugin.LoadArtworkDecoder(); return ArtworkPixels.Decode(img, 64); } }
                catch (Exception) { return null; }
            })));
        }
        private static Color PickFtClubDotColor(string team, string todayOpp, Color oppRing) {
            if (!string.IsNullOrEmpty(todayOpp) && string.Equals(team, todayOpp, StringComparison.OrdinalIgnoreCase)) return oppRing;
            if (string.IsNullOrEmpty(team)) return oppRing; int h = 17;
            for (int i = 0; i < team.Length; i++) h = h * 31 + team[i];
            return FtClubDotPalette[(h & 0x7FFFFFFF) % FtClubDotPalette.Length];
        }
        private static string ShortFtComp(string comp) {
            if (string.IsNullOrEmpty(comp)) return "";
            return comp.Length <= 14 ? comp : comp.Substring(0, 14).Trim();
        }
        private static string FtDeskPersonName(string name) {
            string n = (name ?? "").Trim();
            return n.Length <= 15 ? n : FtName(n);
        }
        private static bool IsMatchInSeasonData(SeasonData sd, LiveMatch.Detail d) {
            if (sd?.Matches == null || d == null) return false; string opp = (d.mineHome ? d.away : d.home)?.Trim() ?? ""; DateTime? md = TryParseIsoDay(d.date);
            for (int i = sd.Matches.Count - 1; i >= 0 && i >= sd.Matches.Count - 8; i--) {
                var m = sd.Matches[i];
                if (m == null || m.Friendly) continue;
                if (md.HasValue && m.Date.HasValue && m.Date.Value.Date == md.Value.Date) return true;
                if (!md.HasValue && opp.Length > 0 && string.Equals(m.Opponent?.Trim(), opp, StringComparison.OrdinalIgnoreCase) && m.Home == d.mineHome
                    && m.GoalsFor == Whole(d.mineHome ? d.hs : d.@as) && m.GoalsAgainst == Whole(d.mineHome ? d.@as : d.hs)) return true;
            }
            return false;
        }
        private static DateTime? TryParseIsoDay(string raw) {
            if (string.IsNullOrWhiteSpace(raw)) return null; string s = raw.Trim();
            if (s.Length >= 10 && DateTime.TryParseExact(s.Substring(0, 10), "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var dt)) return dt.Date;
            return DateTime.TryParse(s, CultureInfo.InvariantCulture, DateTimeStyles.None, out var dt2) ? dt2.Date : null;
        }
        private static string BuildFtDeskMomLine(LiveMatch.Detail d, LiveMatch.Man m, string momRaw, int hs, int @as) {
            string goalTag = "";
            if (d != null && !string.IsNullOrWhiteSpace(momRaw)) {
                int gCnt = 0, lastMin = -1;
                for (int s = 0; s < 2; s++) {
                    var list = s == 0 ? d.hInc : d.aInc;
                    if (list == null) continue;
                    for (int i = 0; i < list.Count; i++) {
                        var inc = list[i];
                        if (inc == null || LiveMatch.GoalIncidentKind(inc.type) != 1 || !SamePerson(inc.p, momRaw)) continue; gCnt++; int mn = FirstMinuteNumber(inc.time);
                        if (mn > 0) lastMin = mn;
                    }
                }
                if (gCnt == 1) {
                    bool decider = hs != @as && Math.Abs(hs - @as) == 1; goalTag = (lastMin > 0 ? ScoreText(lastMin) + "′ " : "") + (decider ? "결승골" : "골");
                }
                else if (gCnt >= 2) goalTag = ScoreText(gCnt) + "골";
            }
            if (m == null) return goalTag; var parts = new List<string>(3);
            if (goalTag.Length > 0) parts.Add(goalTag);
            else if (m.goals is int g && g > 0) parts.Add(ScoreText(g) + "골");
            void Add(int? v, string label, bool suffix) { if (parts.Count < 3 && v is int n && n > 0) parts.Add(suffix ? ScoreText(n) + label : label + " " + ScoreText(n)); }
            Add(m.assists, "도움", true); Add(m.saves, "선방", false); Add(m.keyPasses, "키패스", false); Add(m.dribbles, "드리블", false); int def = (m.tackles ?? 0) + (m.interceptions ?? 0);
            if (parts.Count < 3 && def >= 3) parts.Add("태클·차단 " + ScoreText(def));
            if (parts.Count < 3 && m.shots is int sh && sh >= 3) parts.Add("슈팅 " + ScoreText(sh));
            if (parts.Count < 3 && m.passes is int p && p >= 20 && m.passesOk is int ok) parts.Add("패스 " + Math.Round(100.0 * ok / p) + "%");
            return string.Join(" · ", parts);
        }
        private static void BuildFtMomChips(SeasonData sd, LiveMatch.Detail d, string momRaw, LiveMatch.Man momMan, bool momOurs, bool alreadyInSd,
            out string c0, out string c1, out string c2) {
            c0 = c1 = c2 = "";
            if (sd == null || !momOurs || string.IsNullOrWhiteSpace(momRaw)) return; int baseG = 0, baseA = 0; bool foundPlayer = false;
            if (sd.Players != null) {
                for (int i = 0; i < sd.Players.Count; i++) {
                    var pl = sd.Players[i];
                    if (pl == null || pl.LoanedOut || !SamePerson(pl.Name, momRaw)) continue; baseG = pl.Goals; baseA = pl.Assists; foundPlayer = true; break;
                }
            }
            if (!foundPlayer && LiveHub.SeasonByName(momRaw) is { } sb) { baseG = sb.Goals; baseA = sb.Assists; foundPlayer = true; }
            int addG = alreadyInSd ? 0 : (momMan?.goals ?? 0), addA = alreadyInSd ? 0 : (momMan?.assists ?? 0); int totG = baseG + addG, totA = baseA + addA;
            if (totG > 0 && totA > 0) c0 = $"시즌 {ScoreText(totG)}골 {ScoreText(totA)}도움";
            else if (totG > 0) c0 = $"시즌 {ScoreText(totG)}골";
            else if (totA > 0) c0 = $"시즌 {ScoreText(totA)}도움"; int momTotal = alreadyInSd ? 0 : 1, momConsec = alreadyInSd ? 0 : 1, homeMomConsec = (!alreadyInSd && d.mineHome) ? 1 : 0;
            bool streakAlive = true, homeStreakAlive = d.mineHome;
            if (sd.Matches != null) {
                for (int i = sd.Matches.Count - 1; i >= 0; i--) {
                    var m = sd.Matches[i];
                    if (m == null || m.Friendly) continue; bool isMom = !string.IsNullOrWhiteSpace(m.Potm) && SamePerson(m.Potm, momRaw);
                    if (isMom) momTotal++;
                    if (streakAlive) { if (isMom) momConsec++; else streakAlive = false; }
                    if (homeStreakAlive && m.Home) { if (isMom) homeMomConsec++; else homeStreakAlive = false; } } }
            if (momTotal >= 1) c1 = $"MOM 시즌 {ScoreText(momTotal)}번째";
            if (momConsec >= 2) c2 = $"{ScoreText(momConsec)}경기 연속 MOM";
            else if (homeMomConsec >= 2) c2 = $"홈 {ScoreText(homeMomConsec)}경기 연속 MOM"; }
        private void PopulateFtForm(SeasonData sd, int todayTone, bool alreadyInSd, InFmLook look, Color win) {
            char todayCh = todayTone > 0 ? 'W' : todayTone < 0 ? 'L' : 'D'; char[] recent = _ftRecentBuf; int rn = 0;
            for (int i = sd.Matches.Count - 1; i >= 0 && rn < 30; i--) {
                var m = sd.Matches[i];
                if (m == null || m.Friendly) continue; char oc = m.PenaltyWin ? 'W' : m.PenaltyLoss ? 'L' : m.Outcome; recent[rn++] = oc;
            }
            char[] box5 = _ftBox5Buf; int bCount = 0;
            if (!alreadyInSd) {
                int take = Math.Min(FtFormBoxes - 1, rn);
                for (int i = take - 1; i >= 0; i--) box5[bCount++] = recent[i]; box5[bCount++] = todayCh;
            }
            else {
                int take = Math.Min(FtFormBoxes, rn);
                for (int i = take - 1; i >= 0; i--) box5[bCount++] = recent[i];
            }
            Color winBox = new Color(0.20f, 0.60f, 0.34f, 1f), drawBox = new Color(0.34f, 0.38f, 0.44f, 1f), lossBox = new Color(0.76f, 0.28f, 0.24f, 1f);
            for (int i = 0; i < FtFormBoxes; i++) {
                bool on = i < bCount; SetFtDisplay(_ftFormCells[i], on);
                if (!on) continue; char c = box5[i]; SetFtText(_ftFormCells[i], c == 'W' ? "승" : c == 'L' ? "패" : "무");
                _ftFormCells[i].style.backgroundColor = new StyleColor(c == 'W' ? winBox : c == 'L' ? lossBox : drawBox);
            }
            int wRun = 0, unbRun = 0, lRun = 0; bool wOpen = true, uOpen = true, lOpen = true;
            void Step(char c) {
                if (wOpen) { if (c == 'W') wRun++; else wOpen = false; }
                if (uOpen) { if (c != 'L') unbRun++; else uOpen = false; }
                if (lOpen) { if (c == 'L') lRun++; else lOpen = false; } }
            if (!alreadyInSd) Step(todayCh);
            for (int i = 0; i < rn && (wOpen || uOpen || lOpen); i++) Step(recent[i]);
            string tail = wRun >= 3 ? $"{ScoreText(wRun)}연승"
                : unbRun >= 3 ? $"무패 {ScoreText(unbRun)}경기"
                : wRun == 2 ? "2연승"
                : unbRun == 2 ? "무패 2경기"
                : lRun >= 2 ? $"{ScoreText(lRun)}연패" : "";
            SetFtText(_ftFormTailLbl, tail); SetFtDisplay(_ftFormTailLbl, tail.Length > 0);
            if (tail.Length > 0) _ftFormTailLbl.style.color = new StyleColor(lRun >= 2 ? look.CancelEdge : look.Accent);
        }
        private void PopulateFtNextStrip(SeasonData sd, LiveMatch.Detail d, LiveMatch.TableRowSnap[] tbl, int tn, out int dDays) {
            dDays = -1;
            if (sd == null) {
                SetFtText(_ftNextLeftLbl, "다음 · 시즌 데이터 기다리는 중"); SetFtText(_ftNextRightLbl, ""); return;
            }
            DateTime? today = TryParseIsoDay(d?.date) ?? LiveHub.GameDate?.Date ?? sd.Date?.Date;
            string todayOpp = (d != null ? (d.mineHome ? d.away : d.home) : null)?.Trim() ?? ""; MatchResult next = null;
            if (sd.Upcoming != null) {
                for (int i = 0; i < sd.Upcoming.Count; i++) {
                    var u = sd.Upcoming[i];
                    if (u == null || string.IsNullOrWhiteSpace(u.Opponent)) continue;
                    if (today.HasValue && u.Date.HasValue && u.Date.Value.Date < today.Value.Date) continue;
                    if (today.HasValue && u.Date.HasValue && u.Date.Value.Date == today.Value.Date
                        && todayOpp.Length > 0 && string.Equals(u.Opponent.Trim(), todayOpp, StringComparison.OrdinalIgnoreCase)) continue;
                    next = u; break;
                }
            }
            if (next == null) {
                SetFtText(_ftNextLeftLbl, "다음 · 예정된 공식 경기 없음"); SetFtText(_ftNextRightLbl, ""); return;
            }
            int oppPos = LookupClubRank(sd, tbl, tn, next.Opponent);
            string suffix = next.League && oppPos > 0 ? $" ({ScoreText(oppPos)}위)"
                : (!next.League && !string.IsNullOrWhiteSpace(next.Competition) ? $" ({ShortFtComp(next.Competition.Trim())})"
                : (oppPos > 0 ? $" ({ScoreText(oppPos)}위)" : ""));
            SetFtText(_ftNextLeftLbl, $"다음 · {(next.Home ? "홈 " : "원정 ")}{ShortClub(next.Opponent)}{suffix}"); string right = "";
            if (next.Date is DateTime nd) {
                string dow = KorDayOfWeek(nd.DayOfWeek); string timePart = nd.TimeOfDay.TotalMinutes > 0 ? $"{dow} {nd:HH:mm}" : $"{nd.Month}/{nd.Day}({dow})";
                if (today.HasValue) {
                    dDays = Math.Max(0, (nd.Date - today.Value.Date).Days);
                    right = $"D-{ScoreText(dDays)} · {timePart}"; }
                else right = timePart;
            }
            SetFtText(_ftNextRightLbl, right);
        }
        private static int LookupClubRank(SeasonData sd, LiveMatch.TableRowSnap[] tbl, int tn, string club) {
            if (string.IsNullOrWhiteSpace(club)) return 0; string c = club.Trim();
            for (int i = 0; i < tn; i++)
                if (string.Equals(tbl[i].Team, c, StringComparison.OrdinalIgnoreCase) || string.Equals(ShortClub(tbl[i].Team), ShortClub(c), StringComparison.OrdinalIgnoreCase))
                    return tbl[i].Pos;
            if (sd?.Standings != null)
                for (int i = 0; i < sd.Standings.Count; i++)
                    if (string.Equals(sd.Standings[i].Team, c, StringComparison.OrdinalIgnoreCase) && sd.Standings[i].Position is int p && p > 0)
                        return p;
            return 0;
        }
        private static string KorDayOfWeek(DayOfWeek d) => d switch {
            DayOfWeek.Monday => "월", DayOfWeek.Tuesday => "화", DayOfWeek.Wednesday => "수",
            DayOfWeek.Thursday => "목", DayOfWeek.Friday => "금", DayOfWeek.Saturday => "토", _ => "일"
        };
        private static int LookupPtsAtPos(SeasonData sd, LiveMatch.TableRowSnap[] tbl, int tn, int pos) {
            if (pos <= 0) return -1;
            for (int i = 0; i < tn; i++) if (tbl[i].Pos == pos) return tbl[i].Points;
            if (sd?.Standings != null)
                for (int i = 0; i < sd.Standings.Count; i++)
                    if (sd.Standings[i].Position == pos && sd.Standings[i].Points is int pt) return pt;
            return -1;
        }
        private static string BuildFtZoneLine(SeasonData sd, LiveMatch.TableRowSnap[] tbl, int tn, int nowPos, int ourPts, string matchComp) {
            if (tn <= 0 || nowPos <= 0) return ""; string div = !string.IsNullOrWhiteSpace(sd?.Division) ? sd.Division : (matchComp ?? "");
            int totalTeams = sd?.LeagueSize ?? (sd?.Standings?.Count > 0 ? sd.Standings.Count : 0);
            if (totalTeams > 1 && !string.IsNullOrWhiteSpace(div)) {
                int upLast = 0, poLast = 0, eurLast = 0, downFirst = 0;
                for (int p = 1; p <= totalTeams; p++) {
                    string z = LeagueRules.Zone(div, totalTeams, p);
                    if (z == "champion" || z == "up") upLast = p;
                    else if (z == "playoff") poLast = p;
                    else if (z != null && z.StartsWith("europe", StringComparison.Ordinal)) eurLast = p;
                    else if (z == "down" && downFirst == 0) downFirst = p;
                }
                if (LeagueRules.IsLowerLeague(div) && (upLast > 0 || poLast > 0)) {
                    var parts = new List<string>(2);
                    if (upLast > 0) {
                        int upPts = LookupPtsAtPos(sd, tbl, tn, upLast); int chasePts = LookupPtsAtPos(sd, tbl, tn, upLast + 1);
                        if (nowPos <= upLast && chasePts >= 0) parts.Add($"승격선({ScoreText(upLast)}위) +{ScoreText(Math.Max(0, ourPts - chasePts))}");
                        else if (nowPos > upLast && upPts >= 0) parts.Add($"승격선({ScoreText(upLast)}위)까지 {ScoreText(Math.Max(0, upPts - ourPts))}점");
                    }
                    if (poLast > 0) {
                        int poOutPts = LookupPtsAtPos(sd, tbl, tn, poLast + 1); int poCutPts = LookupPtsAtPos(sd, tbl, tn, poLast);
                        if (nowPos <= poLast && poOutPts >= 0) parts.Add($"PO권 +{ScoreText(Math.Max(0, ourPts - poOutPts))}");
                        else if (nowPos > poLast && poCutPts >= 0) parts.Add($"PO({ScoreText(poLast)}위)까지 {ScoreText(Math.Max(0, poCutPts - ourPts))}점");
                    }
                    if (parts.Count == 0 && downFirst > 1) {
                        int safePts = LookupPtsAtPos(sd, tbl, tn, downFirst);
                        if (safePts >= 0) parts.Add(nowPos < downFirst ? $"강등권과 +{ScoreText(Math.Max(0, ourPts - safePts))}점" : $"잔류선까지 {ScoreText(Math.Max(0, LookupPtsAtPos(sd, tbl, tn, downFirst - 1) - ourPts))}점");
                    }
                    if (parts.Count > 0) return string.Join(" · ", parts);
                }
                else if (LeagueRules.IsTopFlight(div)) {
                    var parts = new List<string>(2); int p1 = LookupPtsAtPos(sd, tbl, tn, 1), p2 = LookupPtsAtPos(sd, tbl, tn, 2);
                    if (nowPos == 1 && p2 >= 0) parts.Add($"2위와 +{ScoreText(Math.Max(0, ourPts - p2))}점");
                    else if (nowPos > 1 && p1 >= 0 && nowPos <= 6) parts.Add($"선두와 {ScoreText(Math.Max(0, p1 - ourPts))}점 차");
                    if (eurLast > 0 && nowPos <= eurLast + 4) {
                        int eurOut = LookupPtsAtPos(sd, tbl, tn, eurLast + 1), eurIn = LookupPtsAtPos(sd, tbl, tn, eurLast);
                        if (nowPos <= eurLast && eurOut >= 0) parts.Add($"유럽권 +{ScoreText(Math.Max(0, ourPts - eurOut))}점");
                        else if (nowPos > eurLast && eurIn >= 0) parts.Add($"유럽권({ScoreText(eurLast)}위)까지 {ScoreText(Math.Max(0, eurIn - ourPts))}점");
                    }
                    if (downFirst > 1 && nowPos >= downFirst - 4) {
                        int downPts = LookupPtsAtPos(sd, tbl, tn, downFirst), safePts = LookupPtsAtPos(sd, tbl, tn, downFirst - 1);
                        if (nowPos < downFirst && downPts >= 0) parts.Add($"강등권과 +{ScoreText(Math.Max(0, ourPts - downPts))}점");
                        else if (nowPos >= downFirst && safePts >= 0) parts.Add($"잔류선까지 {ScoreText(Math.Max(0, safePts - ourPts))}점"); }
                    if (parts.Count > 0) return string.Join(" · ", parts);
                }
            }
            int myIdx = -1;
            for (int i = 0; i < tn; i++) if (tbl[i].Mine) { myIdx = i; break; }
            if (myIdx < 0) return ""; var fb = new List<string>(2);
            if (myIdx > 0) fb.Add($"{ScoreText(tbl[myIdx - 1].Pos)}위와 {ScoreText(Math.Max(0, tbl[myIdx - 1].Points - ourPts))}점 차");
            if (myIdx + 1 < tn) fb.Add($"{ScoreText(tbl[myIdx + 1].Pos)}위에 +{ScoreText(Math.Max(0, ourPts - tbl[myIdx + 1].Points))}점");
            return string.Join(" · ", fb);
        }
        private static string BuildFtSecretaryLine(SeasonData sd, LiveMatch.Detail d, bool isLeague, LiveMatch.TableRowSnap[] tbl, int tn,
            int kickPos, int nowPos, int ourPts, int tone, string badgeTxt, string compMeta, bool alreadyInSd, int nextDays) {
            if (isLeague && tn > 0 && nowPos > 0) {
                int diff = kickPos > 0 ? kickPos - nowPos : 0;
                string p1 = diff > 0 ? $"{ScoreText(nowPos)}위로 올라섰어요."
                    : diff < 0 ? $"{ScoreText(nowPos)}위로 내려앉았어요."
                    : $"{ScoreText(nowPos)}위(승점 {ScoreText(ourPts)})를 지켰어요.";
                int myIdx = -1;
                for (int i = 0; i < tn; i++) if (tbl[i].Mine) { myIdx = i; break; }
                string p2 = "";
                if (myIdx >= 0) {
                    if (nowPos == 1 && myIdx + 1 < tn)
                        p2 = $"2위 {ShortClub(tbl[myIdx + 1].Team)}와 {ScoreText(Math.Max(0, ourPts - tbl[myIdx + 1].Points))}점 차";
                    else if (tone > 0 && myIdx + 1 < tn)
                        p2 = $"{ScoreText(tbl[myIdx + 1].Pos)}위 {ShortClub(tbl[myIdx + 1].Team)}와 {ScoreText(Math.Max(0, ourPts - tbl[myIdx + 1].Points))}점 차";
                    else if (myIdx > 0)
                        p2 = $"{ScoreText(tbl[myIdx - 1].Pos)}위 {ShortClub(tbl[myIdx - 1].Team)}와 {ScoreText(Math.Max(0, tbl[myIdx - 1].Points - ourPts))}점 차";
                }
                int totalTeams = sd?.LeagueSize ?? (sd?.Standings?.Count > 0 ? sd.Standings.Count : 0);
                int rem = sd != null ? Math.Max(0, sd.LeagueFixturesRemaining - (alreadyInSd ? 0 : 1))
                    : (totalTeams >= 10 && tbl[myIdx >= 0 ? myIdx : 0].Played > 0 ? Math.Max(0, (totalTeams - 1) * 2 - tbl[myIdx >= 0 ? myIdx : 0].Played) : -1);
                string p3 = rem > 0 ? $"남은 리그 {ScoreText(rem)}경기예요." : rem == 0 && sd != null ? "리그 일정이 모두 끝났어요." : "";
                if (p2.Length > 0 && p3.Length > 0) return $"{p1} {p2}, {p3}";
                if (p2.Length > 0) return $"{p1} {p2}예요.";
                if (p3.Length > 0) return $"{p1} {p3}";
                return p1;
            }
            string cName = compMeta.Length > 0 ? compMeta : "컵 경기";
            string cRes = badgeTxt == "승부차기 승" ? $"{cName} 승부차기 승리로 마쳤어요."
                : badgeTxt == "승부차기 패" ? $"{cName} 승부차기 끝에 멈췄어요."
                : tone > 0 ? $"{cName} 승리로 마쳤어요."
                : tone < 0 ? $"{cName} 아쉽게 패했어요."
                : $"{cName} 무승부로 마쳤어요.";
            if (nextDays >= 0) return $"{cRes} 다음 공식전까지 {ScoreText(nextDays)}일 남았어요.";
            return sd == null ? $"{cRes} 시즌 데이터를 기다리고 있어요." : cRes; }
        private static void FormatCupOtherScore(string hsRaw, string asRaw, out string mainScore, out string pkNote) {
            pkNote = ""; string h = (hsRaw ?? "-").Trim(), a = (asRaw ?? "-").Trim();
            if (TrySplitCupPkToken(h, out string hMain, out int hPk) && TrySplitCupPkToken(a, out string aMain, out int aPk) && hPk >= 0 && aPk >= 0) {
                mainScore = hMain + " – " + aMain; pkNote = $"PK {ScoreText(hPk)}-{ScoreText(aPk)}"; return;
            }
            if (h.EndsWith("p", StringComparison.OrdinalIgnoreCase) || a.EndsWith("p", StringComparison.OrdinalIgnoreCase)) {
                bool hW = h.EndsWith("p", StringComparison.OrdinalIgnoreCase); mainScore = h.TrimEnd('p', 'P').Trim() + " – " + a.TrimEnd('p', 'P').Trim();
                pkNote = hW ? "홈 승부차기 승" : "원정 승부차기 승"; return;
            }
            mainScore = h + " – " + a;
        }
        private static bool TrySplitCupPkToken(string s, out string main, out int pk) {
            main = s; pk = -1;
            if (string.IsNullOrEmpty(s)) return false; int lp = s.IndexOf('('), rp = lp >= 0 ? s.IndexOf(')', lp + 1) : -1;
            if (lp <= 0 || rp <= lp + 1) return false; string pStr = s.Substring(lp + 1, rp - lp - 1).Trim();
            if (!int.TryParse(pStr, NumberStyles.Integer, CultureInfo.InvariantCulture, out pk)) return false; main = s.Substring(0, lp).Trim();
            return main.Length > 0;
        }
        private static string IncDiag(List<LiveMatch.Inc> list) {
            if (list == null) return "-"; var sb = new System.Text.StringBuilder();
            for (int i = 0; i < list.Count && i < 40; i++) { var x = list[i]; if (x == null) continue; sb.Append(x.type).Append('@').Append(x.time).Append('/').Append(x.p).Append(' '); }
            return sb.ToString();
        }
        private static string InitName(string name) {
            string n = (name ?? "").Trim(); int sp = n.IndexOf(' ');
            return sp > 0 && n.Length > 8 ? n.Substring(0, 1) + ". " + ShortPerson(n.Substring(sp + 1)) : ShortPerson(n);
        }
        private static string FtName(string name) {
            string n = (name ?? "").Trim();
            if (n.Length <= 11) return n; int sp = n.IndexOf(' ');
            if (sp > 0 && sp < n.Length - 1) { string s = n.Substring(0, 1) + ". " + n.Substring(sp + 1).Trim(); return s.Length <= 15 ? s : ShortPerson(n.Substring(n.LastIndexOf(' ') + 1)); }
            return ShortPerson(n);
        }
        private static string FtManLine(LiveMatch.Man m, int max) {
            if (m == null) return ""; var parts = new List<string>(4);
            void Add(int? v, string label, bool suffix) { if (parts.Count < max && v is int n && n > 0) parts.Add(suffix ? n + label : label + " " + n); }
            if (m.goals is int g && g > 0 && parts.Count < max) parts.Add(g + "골"); Add(m.assists, "도움", true); Add(m.saves, "선방", false); Add(m.keyPasses, "키패스", false);
            if (parts.Count < max && m.shots is int sh && sh >= 3) parts.Add("슈팅 " + sh); int def = (m.tackles ?? 0) + (m.interceptions ?? 0);
            if (parts.Count < max && def >= 3) parts.Add("태클·차단 " + def); Add(m.dribbles, "드리블", false);
            if (parts.Count < max && m.passes is int p && p >= 20 && m.passesOk is int ok) parts.Add("패스 " + Math.Round(100.0 * ok / p) + "%");
            return string.Join(" · ", parts);
        }
        private static LiveMatch.Man FindMan(List<LiveMatch.Man> men, string name) {
            if (men == null || string.IsNullOrWhiteSpace(name)) return null;
            for (int i = 0; i < men.Count; i++) if (men[i] != null && SamePerson(men[i].name, name)) return men[i];
            return null;
        }
        private static bool SamePerson(string a, string b) {
            if (string.IsNullOrWhiteSpace(a) || string.IsNullOrWhiteSpace(b)) return false;
            return string.Equals(a.Trim(), b.Trim(), StringComparison.OrdinalIgnoreCase) || string.Equals(ShortPerson(a), ShortPerson(b), StringComparison.OrdinalIgnoreCase);
        }
        private static Color OppClubRing(InFmLook look) =>
            look.Light ? Color.Lerp(look.OpponentEdge, new Color(0.18f, 0.38f, 0.68f, 1f), 0.48f) : Color.Lerp(look.OpponentEdge, new Color(0.40f, 0.60f, 0.88f, 1f), 0.45f);
        private static string AvatarInitials(string name) {
            string s = NoEmoji(ShortPerson(name ?? "")).Trim();
            if (s.Length == 0) return "?"; char c0 = char.ToUpperInvariant(s[0]);
            if (c0 > 0x2E7F) return c0.ToString(); int sp = s.LastIndexOf(' ');
            if (sp > 0 && sp < s.Length - 1) { char c1 = char.ToUpperInvariant(s[sp + 1]); if (c1 <= 0x2E7F && char.IsLetter(c1)) return new string(new[] { c0, c1 }); }
            return c0.ToString();
        }
        private void BindFtFace(VisualElement box, VisualElement face, Label init, string name, Color edge) {
            var look = _igLook; Texture2D tex = null;
            if (!string.IsNullOrWhiteSpace(name) && !_scorerFaces.TryGetValue(name.Trim(), out tex)) _scorerFaces.TryGetValue(ShortPerson(name), out tex);
            Color ring = new Color(edge.r, edge.g, edge.b, tex != null ? 0.84f : 0.96f);
            Color fill = tex != null ? look.CloseBg : Color.Lerp(look.CloseBg, new Color(edge.r, edge.g, edge.b, 1f), look.Light ? 0.14f : 0.22f); fill.a = 0.96f;
            box.style.borderTopColor = box.style.borderRightColor = box.style.borderBottomColor = box.style.borderLeftColor = new StyleColor(ring);
            box.style.backgroundColor = new StyleColor(fill);
            if (tex != null) SetPicture(face, tex); SetFtDisplay(face, tex != null); SetFtDisplay(init, tex == null);
            if (tex == null && init != null) {
                init.style.color = new StyleColor(EnsureContrast(Color.Lerp(look.Text, new Color(edge.r, edge.g, edge.b, 1f), 0.25f), fill, 4.5f, look.Light));
                string ini = AvatarInitials(name); if (init.text != ini) init.text = ini;
            }
        }
        internal static void ResolveFtOutcome(LiveMatch.Detail d, int hs, int @as, out int tone, out string badge, out string pkSuffix) {
            int us = d.mineHome ? hs : @as, them = d.mineHome ? @as : hs; pkSuffix = "";
            if (us != them) { tone = us > them ? 1 : -1; badge = tone > 0 ? "승" : "패"; return; }
            int ph = -1, pa = -1;
            if (!TryParseBracketPk(d.mscore, out ph, out pa)) TryParseBracketPk(d.period, out ph, out pa);
            if (ph < 0 || ph == pa) {
                int h7 = CountIncType(d.hInc, "7"), a7 = CountIncType(d.aInc, "7"), h8 = CountIncType(d.hInc, "8"), a8 = CountIncType(d.aInc, "8");
                if (h7 + a7 + h8 + a8 > 0) {
                    bool pick8 = d.homeWon ? (h8 > a8 && h7 <= a7) : d.awayWon ? (a8 > h8 && a7 <= h7) : (h7 == a7 || (h8 != a8 && h8 + a8 > h7 + a7));
                    ph = pick8 ? h8 : h7; pa = pick8 ? a8 : a7;
                }
            }
            bool hasPkScore = ph >= 0 && pa >= 0 && ph != pa;
            int pkWin = hasPkScore ? ((d.mineHome ? ph > pa : pa > ph) ? 1 : -1) : (d.homeWon != d.awayWon ? ((d.mineHome ? d.homeWon : d.awayWon) ? 1 : -1) : 0);
            if (pkWin != 0) { tone = pkWin; badge = pkWin > 0 ? "승 (승부차기)" : "패 (승부차기)"; if (hasPkScore) pkSuffix = " (PK " + ScoreText(ph) + "-" + ScoreText(pa) + ")"; return; }
            tone = 0; badge = "무";
        }
        private static int CountIncType(List<LiveMatch.Inc> list, string t) { int n = 0; if (list != null) for (int i = 0; i < list.Count; i++) if (list[i]?.type?.Trim() == t) n++; return n; }
        private static bool TryParseBracketPk(string s, out int h, out int a) {
            h = a = -1; if (string.IsNullOrEmpty(s)) return false; int lp = s.IndexOf('('), rp = lp >= 0 ? s.IndexOf(')', lp + 1) : -1; if (rp < 0) return false;
            string sub = s.Substring(lp + 1, rp - lp - 1); int sep = sub.IndexOfAny(new[] { '-', ':' }); if (sep <= 0) return false;
            return int.TryParse(sub.Substring(0, sep).Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out h) && int.TryParse(sub.Substring(sep + 1).Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out a);
        }
        internal static void CollectFtSides(LiveMatch.Detail d, List<FtGoalRow> hGoals, List<FtGoalRow> aGoals, List<string> hReds, List<string> aReds) {
            hGoals.Clear(); aGoals.Clear(); hReds.Clear(); aReds.Clear();
            if (d == null) return;
            for (int side = 0; side < 2; side++) {
                bool srcHome = side == 0; var list = srcHome ? d.hInc : d.aInc; var ownMen = srcHome ? d.hMen : d.aMen; var ownBench = srcHome ? d.hBench : d.aBench;
                var oppMen = srcHome ? d.aMen : d.hMen; var oppBench = srcHome ? d.aBench : d.hBench; var redDst = srcHome ? hReds : aReds;
                if (list != null) {
                    for (int i = 0; i < list.Count; i++) {
                        var inc = list[i]; if (inc == null || string.IsNullOrWhiteSpace(inc.p)) continue; int kind = LiveMatch.GoalIncidentKind(inc.type);
                        if (kind == 1 || kind == 2) {
                            bool forHome = kind == 1 ? srcHome : (LiveMatch.SideHasPlayer(oppMen, oppBench, inc.p) ? srcHome : !LiveMatch.SideHasPlayer(ownMen, ownBench, inc.p) && !srcHome);
                            if (kind == 2 && LiveMatch.SideHasPlayer(d.hMen, d.hBench, inc.p)) forHome = false;
                            else if (kind == 2 && LiveMatch.SideHasPlayer(d.aMen, d.aBench, inc.p)) forHome = true;
                            bool pen = kind == 1 && (LiveMatch.IsPenaltyGoalText(inc.type) || ScorerMarkedPen(d.scorers, inc.p, inc.time));
                            string min = FormatMinute(inc.time), who = InitName(inc.p) + (kind == 2 ? " (자책)" : pen ? " (P)" : ""); string main = min.Length > 0 ? min + " " + who : who;
                            string ast = kind == 1 && !pen && !string.IsNullOrWhiteSpace(inc.p2) && !string.Equals(inc.p2.Trim(), inc.p.Trim(), StringComparison.OrdinalIgnoreCase) ? "도움 " + InitName(inc.p2) : "";
                            (forHome ? hGoals : aGoals).Add(new FtGoalRow(main, ast));
                        }
                        else if (LiveMatch.IsRedIncidentForSide(inc, ownMen)) {
                            string min = FormatMinute(inc.time), line = (min.Length > 0 ? min + " " : "") + ShortPerson(inc.p);
                            if (!redDst.Contains(line)) redDst.Add(line);
                        }
                    }
                }
                if (redDst.Count == 0 && ownMen != null)
                    for (int i = 0; i < ownMen.Count && redDst.Count < 3; i++)
                        if (ownMen[i]?.red == true && !string.IsNullOrWhiteSpace(ownMen[i].name)) redDst.Add(ShortPerson(ownMen[i].name));
            }
        }
        private static bool ScorerMarkedPen(string scorers, string player, string time) {
            if (string.IsNullOrWhiteSpace(scorers) || !LiveMatch.IsPenaltyGoalText(scorers)) return false;
            string p = ShortPerson(player), m = FirstMinuteNumber(time) is int mn && mn > 0 ? mn.ToString(CultureInfo.InvariantCulture) : "";
            foreach (var tok in scorers.Split(ScorerSeparators, StringSplitOptions.RemoveEmptyEntries))
                if (LiveMatch.IsPenaltyGoalText(tok) && ((p.Length > 0 && tok.IndexOf(p, StringComparison.OrdinalIgnoreCase) >= 0) || (m.Length > 0 && System.Text.RegularExpressions.Regex.IsMatch(tok, "(?<!\\d)" + m + "(?!\\d)")))) return true;
            return false;
        }
        private static void PickFtTop3(List<LiveMatch.Man> men, out LiveMatch.Man m1, out LiveMatch.Man m2, out LiveMatch.Man m3) {
            m1 = m2 = m3 = null;
            if (men == null) return; double r1 = -1, r2 = -1, r3 = -1;
            for (int i = 0; i < men.Count; i++) {
                var m = men[i];
                if (m == null || string.IsNullOrWhiteSpace(m.name) || !(m.rating is double r) || r <= 0) continue;
                if (r > r1) { r3 = r2; m3 = m2; r2 = r1; m2 = m1; r1 = r; m1 = m; }
                else if (r > r2) { r3 = r2; m3 = m2; r2 = r; m2 = m; }
                else if (r > r3) { r3 = r; m3 = m; } } }
        private void BuildInFmFt() {
            long t0 = Stopwatch.GetTimestamp(); var (host, root, how) = CreateDocument(OwnName + "InFmFt", 2.4f, out var own);
            _ftObject = host; _ftSettings = own; root.pickingMode = PickingMode.Ignore; var look = _igLook;
            float minFs = 12f / PpPanelScale(), tagFs = Mathf.Max(15f, minFs), bodyFs = Mathf.Max(16.5f, minFs), numFs = Mathf.Max(17.5f, minFs + 0.5f);
            float cardW = FtCardWidth, leftW = Mathf.Round(cardW * 0.50f);
            _ftCache.Clear(); _ftHolder = MakeFtCol();
            _ftHolder.style.position = new StyleEnum<Position>(Position.Absolute); _ftHolder.style.left = _ftHolder.style.right = new StyleLength(0f);
            _ftHolder.style.top = new StyleLength(FtTopY); _ftHolder.style.alignItems = new StyleEnum<Align>(Align.Center); _ftCard = MakeFtCol();
            _ftCard.style.width = new StyleLength(cardW); _ftCard.style.minHeight = new StyleLength(FtCardMinHeight());
            _ftCard.style.backgroundColor = new StyleColor(new Color(look.Bg.r, look.Bg.g, look.Bg.b, 1f));
            _ftCard.style.borderTopWidth = _ftCard.style.borderRightWidth = _ftCard.style.borderBottomWidth = new StyleFloat(1f);
            _ftCard.style.borderTopColor = _ftCard.style.borderRightColor = _ftCard.style.borderBottomColor = new StyleColor(look.Border);
            _ftCard.style.borderLeftWidth = new StyleFloat(4f); _ftCard.style.borderLeftColor = new StyleColor(look.ResolveClubEdge(TryGetOurClubColor()));
            if (_clip) _ftCard.style.overflow = _hidden; Round(_ftCard, _weblookOn ? 4f : 7f);
            // 1. Header row: result pill · Home [our score amber] – [opp score] Away · comp · round · [–][×]
            var head = MakeFtRow(); head.style.minHeight = new StyleLength(38f); Pad(head, 11f, 6f); var headLeft = MakeFtRow();
            headLeft.style.flexGrow = headLeft.style.flexShrink = new StyleFloat(1f); headLeft.style.minWidth = new StyleLength(0f); Try(() => headLeft.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap));
            _ftResBadge = GoalLabel("", tagFs, look.Accent, bold: true);
            Round(_ftResBadge, 3f); Pad(_ftResBadge, 6f, 1.5f); _ftResBadge.style.marginRight = new StyleLength(8f); _ftResBadge.style.flexShrink = new StyleFloat(0f);
            headLeft.Add(_ftResBadge); float scFs = Mathf.Max(22f, minFs + 3f); var scRow = MakeFtRow(); scRow.style.flexShrink = new StyleFloat(0f);
            scRow.Add(_ftHomeLbl = GoalLabel("", scFs, look.Text, bold: true));
            _ftHsLbl = GoalLabel("", scFs, look.Accent, bold: true); _ftHsLbl.style.marginLeft = new StyleLength(6f); scRow.Add(_ftHsLbl);
            scRow.Add(_ftDashLbl = GoalLabel(" – ", scFs, look.Dim, bold: true));
            _ftAsLbl = GoalLabel("", scFs, look.Text, bold: true); _ftAsLbl.style.marginRight = new StyleLength(6f); scRow.Add(_ftAsLbl);
            scRow.Add(_ftAwayLbl = GoalLabel("", scFs, look.Text, bold: true)); headLeft.Add(scRow);
            _ftPkLbl = GoalLabel("", tagFs, look.Accent, bold: true); _ftPkLbl.style.marginLeft = new StyleLength(6f); _ftPkLbl.style.display = DisplayStyle.None; _ftPkLbl.style.flexShrink = new StyleFloat(0f);
            headLeft.Add(_ftPkLbl);
            _ftCompLbl = GoalLabel("", tagFs, look.Dim, bold: false); AllowWrap(_ftCompLbl); _ftCompLbl.style.marginLeft = new StyleLength(8f); _ftCompLbl.style.flexShrink = new StyleFloat(1f);
            headLeft.Add(_ftCompLbl); head.Add(headLeft); _ftBody = MakeFtCol(); _ftBody.style.flexGrow = new StyleFloat(1f);
            if (!_moveBroken) { _mvFt.HasSavedCustomPos(); _mvFt.Folded = false; }
            if (!_moveBroken) _mvFt.AttachHeader(
                this, head, _ftHolder, _ftCard, look, false, CentreX(cardW), FtTopY, cardW, ApplyFtFoldState);
            else Try(() => head.Add(_ftClose = BuildFtCloseButton(look))); _ftCard.Add(head);
            // 7. Tab bar slot: 리그 데스크 | 패스맵 (패스맵 hidden while HasPassMapTab() == false)
            _ftTabRow = MakeFtRow(); Pad(_ftTabRow, 11f, 4f); _ftTabRow.style.borderTopWidth = new StyleFloat(1f); _ftTabRow.style.borderTopColor = new StyleColor(look.Divider);
            _ftTabDeskLbl = GoalLabel("리그 데스크", tagFs, look.Accent, bold: true); StyleWebMinPill(_ftTabDeskLbl, look, true); _ftTabDeskLbl.style.marginRight = new StyleLength(6f);
            _ftTabPassLbl = GoalLabel("패스맵", tagFs, look.Dim, bold: true); StyleWebMinPill(_ftTabPassLbl, look, false);
            _ftTabRow.Add(_ftTabDeskLbl); _ftTabRow.Add(_ftTabPassLbl); SetFtDisplay(_ftTabPassLbl, HasPassMapTab()); SetFtDisplay(_ftTabRow, true);   // ft-title-v1 kept
            _ftBody.Add(_ftTabRow); _ftDeskPane = MakeFtCol(); _ftDeskPane.style.flexGrow = new StyleFloat(1f);
            _ftPassPane = MakeFtCol(); _ftPassPane.style.flexGrow = new StyleFloat(1f); Pad(_ftPassPane, 12f, 10f);
            _ftPassPane.style.borderTopWidth = new StyleFloat(1f); _ftPassPane.style.borderTopColor = new StyleColor(look.Divider);
            _ftPassPane.Add(GoalLabel("패스맵 데이터 기다리는 중", bodyFs, look.Dim, bold: false)); SetFtDisplay(_ftPassPane, false);
            // Main 2-column region
            var mid = MakeFtRow(); mid.style.alignItems = new StyleEnum<Align>(Align.Stretch); mid.style.flexGrow = new StyleFloat(1f);
            mid.style.minHeight = new StyleLength(Mathf.Max(208f, minFs * 13.2f));
            mid.style.borderTopWidth = new StyleFloat(1f); mid.style.borderTopColor = new StyleColor(look.Divider); var left = MakeFtCol();
            left.style.width = new StyleLength(leftW); left.style.flexShrink = new StyleFloat(0f); Pad(left, 10f, 8f); var right = MakeFtCol();
            right.style.flexGrow = right.style.flexShrink = new StyleFloat(1f); right.style.minWidth = new StyleLength(0f);
            right.style.borderLeftWidth = new StyleFloat(1f); right.style.borderLeftColor = new StyleColor(look.Divider); Pad(right, 10f, 8f);
            // Left title row: 리그 순위 | 킥오프 3위 → 2위
            var lHdr = MakeFtRow(); lHdr.style.marginBottom = new StyleLength(4f); _ftLeftTitle = GoalLabel("리그 순위", tagFs, look.Dim, bold: true);
            var lSp = new VisualElement { pickingMode = PickingMode.Ignore }; lSp.style.flexGrow = new StyleFloat(1f);
            _ftLeftMeta = GoalLabel("", tagFs, look.Accent, bold: true); _ftLeftMeta.style.flexShrink = new StyleFloat(0f);
            lHdr.Add(_ftLeftTitle); lHdr.Add(lSp); lHdr.Add(_ftLeftMeta); left.Add(lHdr);
            // 2a. League table (6 rows)
            float posW = Mathf.Max(20f, Mathf.Ceil(minFs * 1.25f)), plW = Mathf.Max(26f, Mathf.Ceil(minFs * 1.6f));
            float gdW = Mathf.Max(32f, Mathf.Ceil(minFs * 1.95f)), ptsW = Mathf.Max(28f, Mathf.Ceil(minFs * 1.75f));
            _ftTblSec = MakeFtCol(); _ftTblSec.style.flexGrow = new StyleFloat(1f);
            for (int i = 0; i < FtTblRows; i++) {
                var r = MakeFtRow(); Round(r, 2.5f); Pad(r, 3.5f, 2f);
                if (i > 0) r.style.marginTop = new StyleLength(1f); _ftTblPos[i] = FtCell(look, posW, false, bodyFs); var dot = new VisualElement { pickingMode = PickingMode.Ignore };
                dot.style.width = dot.style.height = new StyleLength(8f); dot.style.marginRight = new StyleLength(5f); dot.style.flexShrink = new StyleFloat(0f);
                Round(dot, 4f); _ftTblDots[i] = dot;
                var tmWrap = MakeFtRow(); tmWrap.style.flexGrow = tmWrap.style.flexShrink = new StyleFloat(1f); tmWrap.style.minWidth = new StyleLength(0f);
                _ftTblTeam[i] = GoalLabel("", bodyFs, look.Text, bold: false); _ftTblTeam[i].style.flexShrink = new StyleFloat(1f); AllowWrap(_ftTblTeam[i]);
                _ftTblDelta[i] = GoalLabel("", tagFs, look.Accent, bold: true); _ftTblDelta[i].style.marginLeft = new StyleLength(3.5f); _ftTblDelta[i].style.flexShrink = new StyleFloat(0f);
                tmWrap.Add(_ftTblTeam[i]); tmWrap.Add(_ftTblDelta[i]); _ftTblPl[i] = FtCell(look, plW, true, tagFs);
                _ftTblGd[i] = FtCell(look, gdW, true, tagFs); _ftTblPts[i] = FtCell(look, ptsW, true, numFs);
                _ftTblPl[i].style.color = _ftTblGd[i].style.color = new StyleColor(look.Dim);
                Try(() => _ftTblPts[i].style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold));
                r.Add(_ftTblPos[i]); r.Add(dot); r.Add(tmWrap); r.Add(_ftTblPl[i]); r.Add(_ftTblGd[i]); r.Add(_ftTblPts[i]); _ftTblSec.Add(_ftTblRowEls[i] = r);
            }
            var tblSp = new VisualElement { pickingMode = PickingMode.Ignore }; tblSp.style.flexGrow = new StyleFloat(1f); _ftTblSec.Add(tblSp);
            _ftTblFoot = GoalLabel("", tagFs, look.Dim, bold: false); _ftTblFoot.style.marginTop = new StyleLength(4f); AllowWrap(_ftTblFoot);
            _ftTblSec.Add(_ftTblFoot); left.Add(_ftTblSec);
            // 2b. Cup same-day results
            _ftCupMinFs = 0f; _ftOthSec = MakeFtCol(); _ftOthSec.style.flexGrow = new StyleFloat(1f); SetFtDisplay(_ftOthSec, false);
            _ftOthHdr = GoalLabel("다른 경기장", tagFs, look.Dim, bold: true); _ftOthHdr.style.marginTop = new StyleLength(6f); _ftOthHdr.style.marginBottom = new StyleLength(2f); SetFtDisplay(_ftOthHdr, false); _ftOthSec.Add(_ftOthHdr);
            _ftOthEmptyLbl = GoalLabel("같은 날 다른 컵 결과 없음", bodyFs, look.Dim, bold: false); _ftOthEmptyLbl.style.marginTop = new StyleLength(5f); _ftOthSec.Add(_ftOthEmptyLbl);
            for (int i = 0; i < FtOthRows; i++) {
                var wrap = MakeFtCol(); wrap.style.marginTop = new StyleLength(i == 0 ? 1f : 2.5f); Pad(wrap, 2f, 1.5f); if (_weblookOn) StyleWebHairlineRow(wrap, look);
                var r = MakeFtRow();
                // The names split the remaining width. GoalLabel supplies NoWrap + hidden overflow + ellipsis.
                _ftOthHome[i] = FtCell(look, -1f, true, bodyFs); _ftOthAway[i] = FtCell(look, -1f, false, bodyFs);
                _ftOthHome[i].style.flexBasis = _ftOthAway[i].style.flexBasis = new StyleLength(0f);
                // Let UI Toolkit measure the whole padded score, including both sides of a two-digit result.
                var score = _ftOthScore[i] = GoalLabel("", numFs, look.Text, bold: true);
                score.style.width = new StyleLength(StyleKeyword.Auto);
                score.style.flexGrow = score.style.flexShrink = new StyleFloat(0f);
                score.style.marginLeft = score.style.marginRight = new StyleLength(5f);
                score.style.backgroundColor = new StyleColor(look.CloseBg); Round(score, 3f); Pad(score, 4f, 1f);
                Try(() => score.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                Try(() => score.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip));
                Try(() => score.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));
                r.Add(_ftOthHome[i]); r.Add(_ftOthScore[i]); r.Add(_ftOthAway[i]); wrap.Add(r);
                _ftOthPk[i] = GoalLabel("", tagFs, look.Accent, bold: true); _ftOthPk[i].style.marginTop = new StyleLength(1f); Try(() => _ftOthPk[i].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter)); wrap.Add(_ftOthPk[i]);
                _ftOthSec.Add(_ftOthRows[i] = wrap);
            }
            left.Add(_ftOthSec);
            // 3. Right top: 오늘의 선수 (MOM + 3 season chips)
            var momSec = MakeFtCol(); momSec.style.minHeight = new StyleLength(Mathf.Max(124f, minFs * 7.8f));
            var rHdr = GoalLabel("오늘의 선수", tagFs, look.Dim, bold: true); rHdr.style.marginBottom = new StyleLength(5f); momSec.Add(rHdr);
            var momTopRow = MakeFtRow(); BuildFtFace(look, 40f, out _ftMomFaceBox, out _ftMomFace, out _ftMomInit); momTopRow.Add(_ftMomFaceBox);
            var momCol = MakeFtCol(); momCol.style.flexGrow = momCol.style.flexShrink = new StyleFloat(1f); momCol.style.minWidth = new StyleLength(0f); momCol.style.marginLeft = new StyleLength(8f);
            var momNmRow = MakeFtRow();
            _ftMomName = GoalLabel("", Mathf.Max(20f, minFs + 1.5f), look.Text, bold: true); _ftMomName.style.flexShrink = new StyleFloat(1f); AllowWrap(_ftMomName);
            _ftMomVal = GoalLabel("", numFs, Color.white, bold: true); _ftMomVal.style.marginLeft = new StyleLength(6f); _ftMomVal.style.flexShrink = new StyleFloat(0f);
            Round(_ftMomVal, 3f); Pad(_ftMomVal, 5.5f, 1f); momNmRow.Add(_ftMomName); momNmRow.Add(_ftMomVal);
            _ftMomLine = GoalLabel("", bodyFs, look.Dim, bold: false); _ftMomLine.style.marginTop = new StyleLength(2f); AllowWrap(_ftMomLine);
            momCol.Add(momNmRow); momCol.Add(_ftMomLine); momTopRow.Add(momCol); momSec.Add(momTopRow);
            _ftMomWaitLbl = GoalLabel("", bodyFs, look.Dim, bold: false); _ftMomWaitLbl.style.marginTop = new StyleLength(6f); SetFtDisplay(_ftMomWaitLbl, false);
            momSec.Add(_ftMomWaitLbl); _ftChipsBox = MakeFtCol(); _ftChipsBox.style.marginTop = new StyleLength(6f); _ftChipRow1 = MakeFtRow();
            for (int i = 0; i < 3; i++) {
                var ch = GoalLabel("", tagFs, look.Text, bold: true); ch.style.backgroundColor = new StyleColor(look.CloseBg);
                ch.style.borderTopWidth = ch.style.borderRightWidth = ch.style.borderBottomWidth = ch.style.borderLeftWidth = new StyleFloat(1f);
                ch.style.borderTopColor = ch.style.borderRightColor = ch.style.borderBottomColor = ch.style.borderLeftColor = new StyleColor(look.Border);
                Round(ch, 8f); Pad(ch, 5.5f, 1.5f); _ftChips[i] = ch;
            }
            _ftChips[0].style.marginRight = new StyleLength(5f); _ftChipRow1.Add(_ftChips[0]); _ftChipRow1.Add(_ftChips[1]);
            _ftChips[2].style.marginTop = new StyleLength(4f); _ftChips[2].style.alignSelf = new StyleEnum<Align>(Align.FlexStart);
            _ftChipsBox.Add(_ftChipRow1); _ftChipsBox.Add(_ftChips[2]); momSec.Add(_ftChipsBox); right.Add(momSec);
            var rSp = new VisualElement { pickingMode = PickingMode.Ignore }; rSp.style.flexGrow = new StyleFloat(1f); right.Add(rSp);
            // 4. Right bottom: 흐름 (최근 5경기 + 무패/연승)
            var formSec = MakeFtCol(); formSec.style.marginTop = new StyleLength(6f); formSec.style.paddingTop = new StyleLength(6f);
            formSec.style.borderTopWidth = new StyleFloat(1f); formSec.style.borderTopColor = new StyleColor(look.Divider);
            var fHdrRow = MakeFtRow(); fHdrRow.style.marginBottom = new StyleLength(3.5f); var fHdr = GoalLabel("흐름", tagFs, look.Dim, bold: true); var fSp = new VisualElement { pickingMode = PickingMode.Ignore }; fSp.style.flexGrow = new StyleFloat(1f); _ftFormTailLbl = GoalLabel("", tagFs, look.Accent, bold: true); _ftFormTailLbl.style.flexShrink = new StyleFloat(0f); fHdrRow.Add(fHdr); fHdrRow.Add(fSp); fHdrRow.Add(_ftFormTailLbl); formSec.Add(fHdrRow);
            _ftFormWaitLbl = GoalLabel("", tagFs, look.Dim, bold: false); SetFtDisplay(_ftFormWaitLbl, false); formSec.Add(_ftFormWaitLbl);
            _ftFormRow = MakeFtRow(); _ftFormLeadLbl = GoalLabel("최근 5경기", tagFs, look.Dim, bold: false); _ftFormLeadLbl.style.marginRight = new StyleLength(7f); _ftFormLeadLbl.style.flexShrink = new StyleFloat(0f); _ftFormRow.Add(_ftFormLeadLbl);
            float boxSz = Mathf.Max(20f, Mathf.Ceil(minFs * 1.25f));
            for (int i = 0; i < FtFormBoxes; i++) { var cell = GoalLabel("승", tagFs, Color.white, bold: true); cell.style.width = cell.style.height = new StyleLength(boxSz); cell.style.marginRight = new StyleLength(3.5f); cell.style.flexShrink = new StyleFloat(0f); Round(cell, 3f); Try(() => cell.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter)); _ftFormRow.Add(_ftFormCells[i] = cell); }
            formSec.Add(_ftFormRow); right.Add(formSec); mid.Add(left); mid.Add(right); _ftDeskPane.Add(mid);
            // 5. Bottom strip 1: 다음 경기
            var nextRow = MakeFtRow(); Pad(nextRow, 11f, 5f); nextRow.style.minHeight = new StyleLength(Mathf.Max(30f, minFs * 1.9f));
            nextRow.style.borderTopWidth = new StyleFloat(1f); nextRow.style.borderTopColor = new StyleColor(look.Divider);
            _ftNextLeftLbl = GoalLabel("", bodyFs, look.Text, bold: true); _ftNextLeftLbl.style.flexGrow = _ftNextLeftLbl.style.flexShrink = new StyleFloat(1f); _ftNextLeftLbl.style.minWidth = new StyleLength(0f); AllowWrap(_ftNextLeftLbl);
            _ftNextRightLbl = GoalLabel("", tagFs, look.Dim, bold: false); _ftNextRightLbl.style.marginLeft = new StyleLength(8f); _ftNextRightLbl.style.flexShrink = new StyleFloat(0f);
            nextRow.Add(_ftNextLeftLbl); nextRow.Add(_ftNextRightLbl); _ftDeskPane.Add(nextRow);
            // 6. Bottom strip 2: 비서 한 줄
            var secRow = MakeFtRow(); secRow.style.alignItems = new StyleEnum<Align>(Align.FlexStart); Pad(secRow, 11f, 6f);
            secRow.style.minHeight = new StyleLength(Mathf.Max(40f, minFs * 2.5f));
            secRow.style.borderTopWidth = new StyleFloat(1f); secRow.style.borderTopColor = new StyleColor(look.Divider);
            _ftSecTagLbl = GoalLabel("비서", tagFs, look.Accent, bold: true); _ftSecTagLbl.style.marginRight = new StyleLength(7f); _ftSecTagLbl.style.flexShrink = new StyleFloat(0f);
            _ftSecBodyLbl = GoalLabel("", bodyFs, look.Text, bold: false);
            _ftSecBodyLbl.style.flexGrow = _ftSecBodyLbl.style.flexShrink = new StyleFloat(1f); _ftSecBodyLbl.style.minWidth = new StyleLength(0f);
            AllowWrap(_ftSecBodyLbl); secRow.Add(_ftSecTagLbl); secRow.Add(_ftSecBodyLbl); _ftDeskPane.Add(secRow);
            _ftBody.Add(_ftDeskPane); _ftBody.Add(_ftPassPane); _ftCard.Add(_ftBody); _ftHolder.Add(_ftCard); root.Add(_ftHolder);
            _ftCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM ft (lab): built inside FM in {_ftCreateMs:0.0} ms, {how} (infm-ftdesk-v1, {cardW:0}x{FtCardMinHeight():0} px)."); }
        private Label FtCell(InFmLook look, float width, bool rightAlign, float fs) {
            var l = GoalLabel("", fs, look.Text, bold: false);
            if (width > 0) { l.style.width = new StyleLength(width); l.style.flexShrink = new StyleFloat(0f); }
            else { l.style.flexGrow = l.style.flexShrink = new StyleFloat(1f); l.style.minWidth = new StyleLength(0f); }
            if (rightAlign) Try(() => l.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
            return l;
        }
        private void BuildFtFace(InFmLook look, float size, out VisualElement box, out VisualElement face, out Label init) {
            float minFs = 12f / PpPanelScale(); var b = new VisualElement { pickingMode = PickingMode.Ignore };
            b.style.width = b.style.height = new StyleLength(size); b.style.flexShrink = new StyleFloat(0f); b.style.backgroundColor = new StyleColor(look.CloseBg);
            b.style.borderTopWidth = b.style.borderRightWidth = b.style.borderBottomWidth = b.style.borderLeftWidth = new StyleFloat(2f);
            b.style.alignItems = new StyleEnum<Align>(Align.Center); Try(() => b.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Round(b, size * 0.5f); if (_clip) b.style.overflow = _hidden;
            VisualElement fc; try { fc = new Image(); } catch (Exception) { fc = new VisualElement(); }
            fc.pickingMode = PickingMode.Ignore; fc.style.width = fc.style.height = new StyleLength(size - 4f); fc.style.display = DisplayStyle.None; Round(fc, (size - 4f) * 0.5f);
            var lbl = GoalLabel("", Mathf.Max(Mathf.Max(15f, Mathf.Round(size * 0.36f)), minFs), look.Text, bold: true);
            Try(() => lbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter)); b.Add(fc); b.Add(lbl); box = b; face = fc; init = lbl;
        }
        private Button BuildFtCloseButton(InFmLook look) {
            _ftCloseHandler = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(new Action(() => _ftDismissAsk = true));
            var close = new Button { text = "×", pickingMode = PickingMode.Position };
            close.style.fontSize = new StyleLength(Mathf.Max(18f, 12f / PpPanelScale())); close.style.color = new StyleColor(look.Dim);
            close.style.backgroundColor = new StyleColor(look.CloseBg); close.style.width = close.style.height = new StyleLength(24f); close.style.marginLeft = new StyleLength(12f);
            close.style.paddingLeft = close.style.paddingRight = close.style.paddingTop = close.style.paddingBottom = new StyleLength(0f);
            close.style.borderTopWidth = close.style.borderBottomWidth = close.style.borderLeftWidth = close.style.borderRightWidth = new StyleFloat(1f);
            close.style.borderTopColor = close.style.borderBottomColor = close.style.borderLeftColor = close.style.borderRightColor = new StyleColor(look.Border);
            Try(() => close.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter)); Round(close, 5f);
            if (_haveFont) Try(() => close.style.unityFontDefinition = new StyleFontDefinition(_font)); close.add_clicked(_ftCloseHandler); _ftHot = false;
            var enter = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(new Action<PointerEnterEvent>(_ => _ftHot = true));
            var leave = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(new Action<PointerLeaveEvent>(_ => _ftHot = false));
            close.RegisterCallback(enter, TrickleDown.NoTrickleDown); close.RegisterCallback(leave, TrickleDown.NoTrickleDown); _ftHover.Add(enter); _ftHover.Add(leave);
            return close;
        }
        private static VisualElement MakeFtRow() {
            var r = new VisualElement { pickingMode = PickingMode.Ignore }; r.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            r.style.alignItems = new StyleEnum<Align>(Align.Center);
            return r;
        }
        private static VisualElement MakeFtCol() { var c = new VisualElement { pickingMode = PickingMode.Ignore }; c.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column); return c; }
        private void AllowWrap(Label l) { if (l != null && _wrap) Try(() => l.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal)); }
        private static VisualElement MakeFtSep(InFmLook look) {
            var s = new VisualElement { pickingMode = PickingMode.Ignore }; s.style.height = new StyleLength(1f); s.style.marginTop = s.style.marginBottom = new StyleLength(8f);
            s.style.backgroundColor = new StyleColor(look.Divider);
            return s;
        }
        private static void SetFtDisplay(VisualElement el, bool show) {
            if (el == null) return; var want = show ? DisplayStyle.Flex : DisplayStyle.None;
            if (el.style.display != want) el.style.display = new StyleEnum<DisplayStyle>(want);
        }
        private void SetFtText(Label label, string value) {
            if (label == null) return; value ??= "";
            if (_ftCache.TryGetValue(label, out var had) && had == value) return; _ftCache[label] = value; label.text = NoEmoji(value); _ftUpdates++;
        }
        private void DismissInFmFt() { _ftActive = false; _ftHot = _ftLmbWasDown = _ftDismissAsk = false; _mvFt.ClearHot(); SetFtDisplay(_ftCard, false); ReleaseHeldScorerFaces(); }
        private void HideInFmFt(string why) {
            bool had = _ftObject != null; _ftActive = false; ReleaseHeldScorerFaces();
            try { if (_ftObject != null) UnityEngine.Object.Destroy(_ftObject); } catch (Exception) { }
            try { if (_ftSettings != null) UnityEngine.Object.Destroy(_ftSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM ft (lab): removed (" + why + ")."); _mvFt.Detach(); _ftObject = null; _ftSettings = null;
            _ftHolder = _ftCard = _ftBody = _ftTabRow = _ftDeskPane = _ftPassPane = null; _ftTabsWired = false; _ftPassKey = null; _ftTabKeep.Clear();
            _ftTblSec = _ftOthSec = _ftMomFaceBox = _ftMomFace = _ftChipsBox = _ftChipRow1 = _ftFormRow = null;
            _ftResBadge = _ftHomeLbl = _ftHsLbl = _ftDashLbl = _ftAsLbl = _ftAwayLbl = _ftPkLbl = _ftCompLbl = null;
            _ftTabDeskLbl = _ftTabPassLbl = _ftLeftTitle = _ftLeftMeta = _ftTblFoot = _ftOthEmptyLbl = _ftOthHdr = null; _ftMomName = _ftMomVal = _ftMomLine = _ftMomInit = _ftMomWaitLbl = null;
            _ftFormWaitLbl = _ftFormLeadLbl = _ftFormTailLbl = _ftNextLeftLbl = _ftNextRightLbl = _ftSecTagLbl = _ftSecBodyLbl = null; Array.Clear(_ftChips); Array.Clear(_ftFormCells);
            Array.Clear(_ftOthRows); Array.Clear(_ftOthHome); Array.Clear(_ftOthScore); Array.Clear(_ftOthAway); Array.Clear(_ftOthPk);
            Array.Clear(_ftTblRowEls); Array.Clear(_ftTblDots); Array.Clear(_ftTblPos); Array.Clear(_ftTblTeam); Array.Clear(_ftTblDelta);
            Array.Clear(_ftTblPl); Array.Clear(_ftTblGd); Array.Clear(_ftTblPts); _ftCache.Clear(); _ftFaceLoads.Clear(); _ftQueuedFace = null;
            _ftClose = null; _ftCloseHandler = null; _ftHover.Clear(); _ftHot = _ftLmbWasDown = _ftDismissAsk = false;
        }
        private void LogInFmFtMinute(DateTime now) {
            if (_ftLogAt == DateTime.MinValue) { _ftLogAt = now; return; }
            if ((now - _ftLogAt).TotalSeconds < 60) return;
            if (_ftOn && _ftFrames > 0) {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM ftdesk (lab) last minute: frames {_ftFrames}, shown {_ftShownFrames}, text updates {_ftUpdates}, " +
                    $"our work avg {_ftTicks * 1e6 / f / _ftFrames:0.0} µs/frame, worst {_ftTicksMax * 1000.0 / f:0.00} ms, build {(_ftCreateMs < 0 ? "-" : _ftCreateMs.ToString("0.0"))} ms.");
            }
            _ftLogAt = now; _ftTicks = _ftTicksMax = _ftFrames = _ftUpdates = _ftShownFrames = 0;
        }
    }
}
