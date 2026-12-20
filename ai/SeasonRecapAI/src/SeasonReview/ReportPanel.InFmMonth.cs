using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Threading.Tasks;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;
namespace SeasonReview {
    /// <summary>infm-month-v1 (LAB, default OFF): C#-only month &amp; season-end milestone card inside FM27 (RecapOnly-ready, zero win probability).</summary>
    internal sealed partial class ReportPanel {
        private const float MoMonthW = 404f, MoSeasonW = 416f, MoRightX = 24f, MoMonthTopY = 670f, MoSeasonTopY = 118f;
        private const double MoHoldSeconds = 20.0;
        private readonly struct MoBase {
            public readonly int Apps, Goals, Assists; public readonly double RatingSum;
            public MoBase(int a, int g, int s, double r) { Apps = a; Goals = g; Assists = s; RatingSum = r; }
        }
        private sealed class MoSnap {
            public bool IsSeason; public sbyte DeltaTone; public ArtworkImage Face;
            public string Key, Badge, Title, Club, Kpi1K, Kpi1V, Kpi2K, Kpi2V, Kpi3K, Kpi3V, HeroRole, HeroName, HeroSub, Row1K, Row1V, Row2K, Row2V, Foot;
        }
        private GameObject _moObject;
        private PanelSettings _moSettings;
        private VisualElement _moCard, _moBody, _moFaceBox, _moFaceFallback;
        private Image _moFaceImg;
        private Label _moBadgeLbl, _moTitleLbl, _moClubLbl, _moK1K, _moK1V, _moK2K, _moK2V, _moK3K, _moK3V;
        private Label _moHeroRole, _moHeroName, _moHeroSub, _moFaceInitial, _moR1K, _moR1V, _moR2K, _moR2V, _moFootLbl;
        private Button _moMinBtn;
        private readonly List<object> _moHover = new();
        private readonly HashSet<string> _moShownKeys = new(StringComparer.Ordinal);
        private readonly Dictionary<string, MoBase> _moBaseSquad = new(StringComparer.Ordinal);
        private MoSnap _moActive;
        private Texture2D _moFaceTex;
        private ArtworkImage _moFacePending;
        private Task<(ArtworkImage Img, ArtworkPixels Pix, Exception Err)> _moFaceTask;
        private bool _monthOn, _moBroken, _moVisible, _moReading, _moMin, _moPlaceLoaded, _moCardHot, _moHdrHot, _moBtnHot, _moDragging, _moLmbWas, _moMinAsk, _moCloseAsk;
        private bool _moSawRemFixtures, _moBuiltSeason;
        private int _moSeedYm, _moPendingTargetYm, _moBaseYm, _moFitAt;
        private float _moRight = -1f, _moTop = -1f, _moDragRight, _moDragTop;
        private PpPoint _moDragFrom;
        private double _moHoldLeft, _moCreateMs = -1;
        private string _moCareerKey, _moLastDateRaw, _moClosedKey;
        private DateTime _moNextCheck = DateTime.MinValue, _moLastFrame = DateTime.MinValue, _moLogAt = DateTime.MinValue;
        private long _moTicks, _moTicksMax, _moFrames, _moShownFrames;
        private static string MoPlacePath => Path.Combine(BepInEx.Paths.ConfigPath, "yagobi-infm-month.txt");
        private void TickInFmMonth() {
            if (_moBroken) return;
            if (!_monthOn) { if (_moObject != null) HideInFmMonth("off"); return; }
            var now = DateTime.UtcNow;
            long t0 = Stopwatch.GetTimestamp();
            try {
                _moFrames++;
                if (_sevenId == null || (_moVisible && !_moMin && !_open && !LiveMatch.LiveNow)) PumpMonthFace();
                double dt = _moLastFrame == DateTime.MinValue ? 0.0 : Math.Min(0.25, (now - _moLastFrame).TotalSeconds);
                _moLastFrame = now;
                if (_open || LiveMatch.LiveNow || LiveMatch.CardNow != null) { if (_moVisible) SetMonthVisible(false); return; }
                if (_moActive != null && _moActive.Key != _moClosedKey) {
                    if (_moObject == null || _moBuiltSeason != _moActive.IsSeason) {
                        if (_moObject != null) DestroyMonthDocument("layout");
                        BuildInFmMonth(_moActive.IsSeason); BindInFmMonth(_moActive); }
                    TickMonthMouse();
                    if (_moActive == null) return;
                    SetMonthVisible(true); _moShownFrames++;
                    if (!_moCardHot && !_moHdrHot && !_moBtnHot && !_moDragging && (_moHoldLeft -= dt) <= 0.0)
                    { Plugin.L.LogInfo("In-FM month (lab): auto-closed (20 s)."); DismissInFmMonth(); return; } }
                if ((_sevenId != null && _moVisible && _moMin) || now < _moNextCheck) return;
                _moNextCheck = now.AddSeconds(1);
                CheckInFmMonthTrigger();
            } catch (Exception e) {
                _moBroken = true;
                try { Plugin.L.LogWarning("In-FM month (lab) switched off for this session after an error: " + e.Message); } catch (Exception) { }
                HideInFmMonth("error");
            } finally {
                try { long spent = Stopwatch.GetTimestamp() - t0; _moTicks += spent; if (spent > _moTicksMax) _moTicksMax = spent; LogInFmMonthMinute(now); }
                catch (Exception) { } }
        }
        private void CheckInFmMonthTrigger() {
            if (!SeasonController.CareerLoaded()) {
                _moCareerKey = _moLastDateRaw = null; _moSeedYm = _moPendingTargetYm = _moBaseYm = 0;
                _moSawRemFixtures = false; _moActive = null; _moBaseSquad.Clear();
                if (_moObject != null) DestroyMonthDocument("no career");
                return; }
            var bindings = GameReader.TryGetBindings();
            if (bindings == null || GameReader.Peek(bindings, "GameProcessing") == "True") return;
            string rawDate = GameReader.Peek(bindings, "CurrentGameDate");
            var sd = LiveHub.LastSeasonData;
            if (sd != null && sd.Date is DateTime sdd) {
                string cKey = (sd.Career ?? "") + "|" + (sd.Club ?? "");
                if (_moCareerKey != null && _moCareerKey != cKey) { _moSeedYm = _moPendingTargetYm = 0; _moSawRemFixtures = false; _moBaseSquad.Clear(); _moActive = null; }
                _moCareerKey = cKey;
                if (sd.LeagueFixturesRemaining > 0) _moSawRemFixtures = true;
                int sdYm = sdd.Year * 12 + (sdd.Month - 1);
                if (_moBaseYm != sdYm && sdd.Day <= 10) CaptureMonthBaseline(sd, sdYm);
                if (_moSawRemFixtures && sd.LeagueFixturesRemaining == 0 && (sd.Total?.Played ?? 0) > 0) {
                    string skey = cKey + "|season|" + (sd.Season ?? sdd.Year.ToString(CultureInfo.InvariantCulture));
                    if (_moShownKeys.Add(skey)) { ShowMonthSnap(BuildSeasonCardSnap(sd, skey)); return; } }
                if (_moPendingTargetYm > 0 && sdYm > _moPendingTargetYm) {
                    int targetYm = _moPendingTargetYm; _moPendingTargetYm = 0;
                    string mkey = cKey + "|m|" + targetYm.ToString(CultureInfo.InvariantCulture);
                    if (_moShownKeys.Add(mkey)) {
                        var snap = BuildMonthCardSnap(sd, targetYm / 12, (targetYm % 12) + 1, mkey);
                        CaptureMonthBaseline(sd, sdYm);
                        if (snap != null) ShowMonthSnap(snap); } } }
            if (string.IsNullOrEmpty(rawDate) || rawDate == _moLastDateRaw) {
                if (_moPendingTargetYm > 0 && (sd?.Date == null || (sd.Date.Value.Year * 12 + (sd.Date.Value.Month - 1)) <= _moPendingTargetYm)) RequestQuietMonthRead();
                return; }
            _moAskCount = 0; _moAskAt = DateTime.UtcNow;   // month-ask-v1: a new game day gives the normal read 25 s first
            _moLastDateRaw = rawDate;
            if (!GameText.TryParseGameDate(rawDate, out var today)) return;
            int ym = today.Year * 12 + (today.Month - 1);
            if (_moSeedYm == 0 || ym < _moSeedYm || ym > _moSeedYm + 2) { _moSeedYm = ym; _moPendingTargetYm = 0; return; }
            if (ym == _moSeedYm + 1) { _moPendingTargetYm = _moSeedYm; _moSeedYm = ym; RequestQuietMonthRead(); }
        }
        // month-ask-v1 (Fable FIX-1): wait 25 s for the normal read, then at most 3 asks 30 s apart; after that the month is dropped.
        private int _moAskCount; private DateTime _moAskAt = DateTime.MinValue;
        private void RequestQuietMonthRead() {
            var nowU = DateTime.UtcNow;
            if (_moAskAt == DateTime.MinValue) { _moAskAt = nowU; return; }
            if ((nowU - _moAskAt).TotalSeconds < (_moAskCount == 0 ? 25 : 30)) return;
            if (_moAskCount >= 3) { Plugin.L.LogInfo("In-FM month (lab): month read not ready after 3 asks, month card skipped."); _moPendingTargetYm = 0; _moAskCount = 0; _moAskAt = DateTime.MinValue; return; }
            if (_moReading || _open || _prefetching || _controller.PanelReadPending || _controller.GameBusy() || !GameHasFocus()) return;
            _moReading = true; _moAskCount++; _moAskAt = nowU;
            _controller.RequestPanelRead(m => { _moReading = false; if (m != null && m.Message == null && _lastShown == null) { _lastShown = m; _lastShownAt = DateTime.Now; _lastShownPre = true; } }, userWaiting: false);
        }
        private void CaptureMonthBaseline(SeasonData sd, int ym) {
            _moBaseYm = ym; _moBaseSquad.Clear();
            foreach (var p in sd.Squad)
                if (!string.IsNullOrWhiteSpace(p.Name))
                    _moBaseSquad[p.PersonId?.ToString(CultureInfo.InvariantCulture) ?? p.Name] = new MoBase(p.Appearances, p.Goals, p.Assists, p.AverageRating * p.Appearances);
        }
        private MoSnap BuildMonthCardSnap(SeasonData sd, int year, int month, string key) {
            int w = 0, d = 0, l = 0, gf = 0, ga = 0, startPos = 0, endPos = sd.LeaguePosition ?? 0;
            for (int i = 0; i < sd.Matches.Count; i++) {
                var m = sd.Matches[i];
                if (m == null || !m.League || m.Friendly || m.PlayOff || m.Date is not DateTime dt || dt.Year != year || dt.Month != month) continue;
                gf += m.GoalsFor; ga += m.GoalsAgainst;
                if (m.Outcome == 'W') w++; else if (m.Outcome == 'L') l++; else d++; }
            for (int i = 0; i < sd.PositionHistory.Count; i++) {
                var pt = sd.PositionHistory[i]; if (pt.Position <= 0) continue;
                if (pt.Date.Year < year || (pt.Date.Year == year && pt.Date.Month < month)) startPos = pt.Position;
                else if (pt.Date.Year == year && pt.Date.Month == month) { if (startPos == 0) startPos = pt.Position; endPos = pt.Position; } }
            int delta = startPos > 0 && endPos > 0 ? startPos - endPos : 0;
            string rankTxt = endPos > 0 ? ScoreText(endPos) + "위 " + (delta > 0 ? "▲" + ScoreText(delta) : delta < 0 ? "▼" + ScoreText(-delta) : "—") : "—";
            bool hasBase = _moBaseSquad.Count > 0;
            PlayerSeason potm = null, topG = null; double bestRt = -1; int bestApps = 0, bestGoals = 0;
            foreach (var p in sd.Squad) {
                if (string.IsNullOrWhiteSpace(p.Name)) continue;
                int apps = p.Appearances, goals = p.Goals; double rt = p.AverageRating;
                if (hasBase && _moBaseSquad.TryGetValue(p.PersonId?.ToString(CultureInfo.InvariantCulture) ?? p.Name, out var b)) {
                    int da = p.Appearances - b.Apps;
                    if (da > 0) { apps = da; goals = Math.Max(0, p.Goals - b.Goals); double ds = p.AverageRating * p.Appearances - b.RatingSum; if (ds > 0 && ds / da <= 10.0) rt = ds / da; }
                }
                if (apps >= 3 && rt > bestRt) { bestRt = rt; bestApps = apps; potm = p; }
                if (goals > bestGoals) { bestGoals = goals; topG = p; } }
            if (potm == null) foreach (var p in sd.Squad) if (p.Appearances >= 3 && p.AverageRating > bestRt) { bestRt = p.AverageRating; bestApps = p.Appearances; potm = p; }
            MatchResult next = null;
            for (int i = 0; i < sd.Upcoming.Count; i++) if (sd.Upcoming[i] != null && !string.IsNullOrWhiteSpace(sd.Upcoming[i].Opponent)) { next = sd.Upcoming[i]; break; }
            string nextTxt = next != null ? (next.Date is DateTime nd ? nd.ToString("M/d ", CultureInfo.InvariantCulture) : "") + (next.Home ? "홈 vs " : "원정 vs ") + ShortClub(next.Opponent) : "예정된 공식 경기 없음";
            return new MoSnap {
                IsSeason = false, Key = key, Badge = "월간", Title = ScoreText(month) + "월 결산", Club = ShortClub(sd.Club),
                Kpi1K = $"리그 {w + d + l}경기", Kpi1V = $"{ScoreText(w)}승 {ScoreText(d)}무 {ScoreText(l)}패",
                Kpi2K = $"득실차 {gf - ga:+0;-0;0}", Kpi2V = $"{ScoreText(gf)}득 · {ScoreText(ga)}실",
                Kpi3K = "순위 변화", Kpi3V = rankTxt, DeltaTone = (sbyte)(delta > 0 ? 1 : delta < 0 ? -1 : 0),
                HeroRole = w + d + l > 0 ? $"이달의 선수   ·   팀 승률 {100d * w / (w + d + l):0}% (리그)" : "이달의 선수", HeroName = potm != null ? ShortPerson(potm.Name) : "선수 집계 중",
                HeroSub = potm != null ? $"평균 {bestRt:0.00} · {ScoreText(bestApps)}경기" : "3경기 이상 뛴 선수부터 표시해요",
                Face = potm?.PersonId is uint pid ? sd.Artwork?.Face(pid) : (potm != null ? LiveHub.FaceByName(potm.Name) : null),
                Row1K = "최다 득점", Row1V = topG != null && bestGoals > 0 ? $"{ShortPerson(topG.Name)} · {ScoreText(bestGoals)}골" : "득점 없음",
                Row2K = "다음 첫 경기", Row2V = nextTxt, Foot = "20초 뒤 닫힘 · 마우스 올리면 유지 · Ctrl+F6 전체 결산"
            };
        }
        private MoSnap BuildSeasonCardSnap(SeasonData sd, string key) {
            int pos = sd.LeaguePosition ?? 0, pts = sd.PointsFromTable ?? sd.Total?.Points ?? 0, minApps = Math.Max(3, sd.PlayerOfTheSeasonMinimum);
            PlayerSeason topG = null, topA = null, topR = sd.PlayerOfTheSeason; double bestR = topR?.AverageRating ?? -1;
            foreach (var p in sd.Squad) {
                if (string.IsNullOrWhiteSpace(p.Name)) continue;
                if (p.Goals > (topG?.Goals ?? 0)) topG = p;
                if (p.Assists > (topA?.Assists ?? 0)) topA = p;
                if (topR == null && p.Appearances >= minApps && p.AverageRating > bestR) { bestR = p.AverageRating; topR = p; } }
            if (topR == null) foreach (var p in sd.Squad) if (p.Appearances >= 3 && p.AverageRating > bestR) { bestR = p.AverageRating; topR = p; }
            var tr = sd.Total;
            return new MoSnap {
                IsSeason = true, Key = key, Badge = "시즌", Title = (string.IsNullOrWhiteSpace(sd.Season) ? "" : sd.Season.Trim() + " ") + "시즌 결산", Club = ShortClub(sd.Club),
                Kpi1K = "최종 순위", Kpi1V = pos > 0 ? ScoreText(pos) + "위" : "순위 집계 중",
                Kpi2K = tr?.Played > 0 ? $"승점 · 경기당 {(double)pts / tr.Played:0.00}" : "승점",
                Kpi2V = sd.PointsFromTable.HasValue || tr != null ? ScoreText(pts) + "점" : "승점 집계 중",
                Kpi3K = tr != null ? $"리그 {tr.Played}경기" : "리그 전적",
                Kpi3V = tr != null ? $"{tr.Won}승{tr.Drawn}무{tr.Lost}패" : "기록 집계 중",
                HeroRole = "평균 평점 1위", HeroName = topR != null ? ShortPerson(topR.Name) : "—",
                HeroSub = topR != null ? $"평점 {topR.AverageRating:0.00} · {ScoreText(topR.Appearances)}경기" : "",
                Face = topR?.PersonId is uint pid ? sd.Artwork?.Face(pid) : (topR != null ? LiveHub.FaceByName(topR.Name) : null),
                Row1K = "최다 득점", Row1V = topG != null && topG.Goals > 0 ? $"{ShortPerson(topG.Name)} · {ScoreText(topG.Goals)}골" : "—",
                Row2K = "최다 도움", Row2V = topA != null && topA.Assists > 0 ? $"{ShortPerson(topA.Name)} · {ScoreText(topA.Assists)}도움" : "—",
                Foot = tr?.Played > 0
                    ? $"{tr.GoalsFor}득점 · {tr.GoalsAgainst}실점 · 득실차 {tr.GoalsFor - tr.GoalsAgainst:+0;-0;0}   |   Ctrl+F6 전체 결산"
                    : "Ctrl+F6 에서 전체 결산"
            };
        }
        private void ShowMonthSnap(MoSnap snap) {
            _moActive = snap; _moHoldLeft = MoHoldSeconds;
            if (_moObject != null && _moBuiltSeason != snap.IsSeason) DestroyMonthDocument("mode");
            if (_moObject == null) BuildInFmMonth(snap.IsSeason);
            BindInFmMonth(snap); SetMonthVisible(true);
            Plugin.L.LogInfo($"In-FM month (lab): shown '{snap.Title}' ({snap.Club}).");
        }
        private void BindInFmMonth(MoSnap s) {
            bool standard = _igLook.Id == "muk";
            var look = standard ? Set51.Standard : _igLook;
            var edge = look.ResolveClubEdge(TryGetOurClubColor());
            _moCard.style.borderTopColor = new StyleColor(edge);
            _moFaceBox.style.borderLeftColor = _moFaceBox.style.borderRightColor =
                _moFaceBox.style.borderTopColor = _moFaceBox.style.borderBottomColor = new StyleColor(look.Accent);
            _moBadgeLbl.text = NoEmoji(s.Badge); _moTitleLbl.text = NoEmoji(s.Title); _moClubLbl.text = NoEmoji(s.Club);
            _moK1K.text = s.Kpi1K; _moK1V.text = NoEmoji(s.Kpi1V); _moK2K.text = s.Kpi2K; _moK2V.text = NoEmoji(s.Kpi2V); _moK3K.text = s.Kpi3K; _moK3V.text = NoEmoji(s.Kpi3V);
            _moK3V.style.color = new StyleColor(s.DeltaTone > 0 ? (standard ? Set51.Mint : look.Assist) : s.DeltaTone < 0 ? look.CancelEdge : look.Accent);
            _moHeroRole.text = s.HeroRole; _moHeroName.text = NoEmoji(s.HeroName); _moHeroSub.text = NoEmoji(s.HeroSub);
            _moFaceInitial.text = s.HeroName.Length > 0 ? s.HeroName.Substring(0, 1) : "★";
            _moR1K.text = s.Row1K; _moR1V.text = NoEmoji(s.Row1V); _moR2K.text = s.Row2K; _moR2V.text = NoEmoji(s.Row2V); _moFootLbl.text = NoEmoji(s.Foot);
            BindMonthFace(s.Face);
        }
        private void BindMonthFace(ArtworkImage img) {
            if (img != null && _textures.TryGetValue(img, out var cached) && cached != null)
            { SetFacePicture(_moFaceImg, cached); _moFaceImg.style.display = DisplayStyle.Flex; _moFaceFallback.style.display = DisplayStyle.None; return; }
            _moFaceImg.style.display = DisplayStyle.None; _moFaceFallback.style.display = DisplayStyle.Flex;
            if (img == null || _moFaceTask != null || ReferenceEquals(_moFacePending, img)) return;
            try { Plugin.LoadArtworkDecoder(); } catch (Exception) { return; }
            _moFacePending = img;
            _moFaceTask = Task.Run(() => { try { using (DiskWrites.Forbid(PanelRead.Reason)) { if (img.Bytes == null) throw new InvalidDataException("no face"); return (img, ArtworkPixels.Decode(img, 128), (Exception)null); } } catch (Exception e) { return (img, (ArtworkPixels)null, e.GetBaseException()); } });
        }
        private void PumpMonthFace() {
            if (_moFaceTask == null || !_moFaceTask.IsCompleted) return;
            var t = _moFaceTask; _moFaceTask = null; _moFacePending = null; if (t.IsFaulted || t.IsCanceled) return;
            var (img, pix, err) = t.GetAwaiter().GetResult(); var tex = UploadPicture(img, pix, err); if (tex == null) return;
            if (_moFaceTex != null) try { UnityEngine.Object.Destroy(_moFaceTex); } catch (Exception) { }
            _moFaceTex = tex;
            if (_moFaceImg != null && _moActive != null && ReferenceEquals(_moActive.Face, img)) { SetFacePicture(_moFaceImg, tex); _moFaceImg.style.display = DisplayStyle.Flex; _moFaceFallback.style.display = DisplayStyle.None; }
        }
        private void BuildInFmMonth(bool isSeason) {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFmMonth", 2.45f, out var own);
            _moObject = host; _moSettings = own; _moBuiltSeason = isSeason; _moHover.Clear(); root.pickingMode = PickingMode.Ignore;
            bool standard = _igLook.Id == "muk";
            var look = standard ? Set51.Standard : _igLook;
            var edge = look.ResolveClubEdge(TryGetOurClubColor());
            _moCard = new VisualElement { pickingMode = PickingMode.Position }; MoHover(_moCard, v => _moCardHot = v);
            _moCard.style.display = DisplayStyle.None; _moCard.style.position = Position.Absolute; _moCard.style.width = isSeason ? MoSeasonW : MoMonthW;
            _moCard.style.backgroundColor = new StyleColor(look.Bg);
            Set51.Frame(_moCard, edge, 1f);
            if (look.Broadcast7) Round(_moCard, 2f);
            if (!standard)
                _moCard.style.borderRightColor = _moCard.style.borderLeftColor = _moCard.style.borderBottomColor = new StyleColor(look.Border);
            if (_clip) _moCard.style.overflow = _hidden;
            Pad(_moCard, 12f, 10f);
            var hdr = MakeFtRow(); hdr.pickingMode = PickingMode.Position; MoHover(hdr, v => _moHdrHot = v);
            var pill = new VisualElement { pickingMode = PickingMode.Ignore }; pill.style.backgroundColor = new StyleColor(look.Accent); pill.style.marginRight = new StyleLength(8f);
            Round(pill, 4f); Pad(pill, 8f, 2f); pill.Add(_moBadgeLbl = GoalLabel("", 13.5f, RelLum(look.Accent) < .18f ? Color.white : Set51.Ink, bold: true));
            _moTitleLbl = GoalLabel("", 19f, look.Text, bold: true);
            _moClubLbl = GoalLabel("", 14.5f, look.Dim, bold: true); _moClubLbl.style.marginLeft = new StyleLength(7f); _moClubLbl.style.flexGrow = new StyleFloat(1f);
            _moMinBtn = MoBtn(_moMin ? "+" : "–", look, () => _moMinAsk = true, 6f);
            hdr.Add(pill); hdr.Add(_moTitleLbl); hdr.Add(_moClubLbl);
            var moX = MoBtn("×", look, () => _moCloseAsk = true, 4f);
            if (_sevenId != null)
            {
                // The independent month header does not use AttachHeader.
                var settings = MoBtn("", _sevenLook, AskSevenSettings, 4f);
                GearGlyph(settings, _sevenLook.Bg, _sevenLook.Accent);
                hdr.Add(settings);
                SevenFrame(_moCard, settings, _moMinBtn, moX);
                HoverReveal(_moCard, settings, _moMinBtn, moX);
            }
            else HoverReveal(_moCard, _moMinBtn, moX);
            hdr.Add(_moMinBtn); hdr.Add(moX); _moCard.Add(hdr);
            _moBody = new VisualElement { pickingMode = PickingMode.Ignore }; _moBody.style.flexGrow = 1f;
            _moBody.style.justifyContent = Justify.SpaceBetween;
            _moBody.Add(MakeFtSep(look));
            var kpis = MakeFtRow();
            kpis.Add(MakeMoKpi(look, out _moK1K, out _moK1V, 6f)); kpis.Add(MakeMoKpi(look, out _moK2K, out _moK2V, 6f)); kpis.Add(MakeMoKpi(look, out _moK3K, out _moK3V, 0f));
            _moBody.Add(kpis); _moBody.Add(MakeFtSep(look));
            var hero = MakeFtRow();
            hero.style.backgroundColor = new StyleColor(standard ? Set51.Head : look.CloseBg);
            hero.style.flexGrow = 1f;
            Round(hero, look.Broadcast7 ? 2f : 6f);
            Pad(hero, 10f, 7f);
            if (_weblookOn) { hero.style.borderTopWidth = hero.style.borderBottomWidth = hero.style.borderLeftWidth = hero.style.borderRightWidth = new StyleFloat(1f); hero.style.borderTopColor = hero.style.borderBottomColor = hero.style.borderLeftColor = hero.style.borderRightColor = new StyleColor(look.Border); }
            if (look.Broadcast7) BroadcastKey(hero, look.Accent, 4f);
            _moFaceBox = new VisualElement { pickingMode = PickingMode.Ignore }; _moFaceBox.style.width = _moFaceBox.style.height = new StyleLength(46f);
            _moFaceBox.style.marginRight = new StyleLength(10f); _moFaceBox.style.backgroundColor = new StyleColor(look.Bg);
            _moFaceBox.style.borderTopWidth = _moFaceBox.style.borderBottomWidth = _moFaceBox.style.borderLeftWidth = _moFaceBox.style.borderRightWidth = new StyleFloat(2f);
            _moFaceBox.style.borderTopColor = _moFaceBox.style.borderBottomColor = _moFaceBox.style.borderLeftColor = _moFaceBox.style.borderRightColor = new StyleColor(look.Border);
            if (_clip) _moFaceBox.style.overflow = _hidden; Round(_moFaceBox, 23f);
            _moFaceImg = new Image { pickingMode = PickingMode.Ignore }; _moFaceImg.style.width = _moFaceImg.style.height = new StyleLength(42f); _moFaceImg.style.display = DisplayStyle.None;
            _moFaceFallback = new VisualElement { pickingMode = PickingMode.Ignore }; _moFaceFallback.style.width = _moFaceFallback.style.height = new StyleLength(42f);
            _moFaceFallback.style.alignItems = new StyleEnum<Align>(Align.Center); Try(() => _moFaceFallback.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            _moFaceFallback.Add(_moFaceInitial = GoalLabel("★", 18f, look.Accent, bold: true));
            _moFaceBox.Add(_moFaceImg); _moFaceBox.Add(_moFaceFallback);
            var hCol = new VisualElement { pickingMode = PickingMode.Ignore }; hCol.style.flexGrow = hCol.style.flexShrink = new StyleFloat(1f);
            hCol.Add(_moHeroRole = GoalLabel("", 13.5f, look.Accent, bold: true)); hCol.Add(_moHeroName = GoalLabel("", 20f, look.Text, bold: true)); hCol.Add(_moHeroSub = GoalLabel("", 14.5f, look.Dim, bold: false));
            hero.Add(_moFaceBox); hero.Add(hCol); _moBody.Add(hero);
            _moBody.Add(MakeMoLine(look, out _moR1K, out _moR1V, 7f)); _moBody.Add(MakeMoLine(look, out _moR2K, out _moR2V, 4f));
            _moFootLbl = GoalLabel("", 13.5f, isSeason ? look.Accent : look.Dim, bold: isSeason); _moFootLbl.style.marginTop = new StyleLength(8f);
            _moBody.Add(_moFootLbl); _moCard.Add(_moBody); root.Add(_moCard);
            if (!_moPlaceLoaded) LoadMonthPlace();
            ApplyMonthPlace(); ApplyMonthMin();
            _moCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
        }
        private VisualElement MakeMoKpi(InFmLook look, out Label k, out Label v, float mr) {
            var box = new VisualElement { pickingMode = PickingMode.Ignore }; box.style.flexGrow = box.style.flexShrink = new StyleFloat(1f); box.style.flexBasis = new StyleLength(0f);
            if (mr > 0f) box.style.marginRight = new StyleLength(mr);
            box.style.backgroundColor = new StyleColor(look.CloseBg); Round(box, look.Broadcast7 ? 2f : 5f); Pad(box, 4f, 5f);
            if (_weblookOn) { box.style.borderTopWidth = box.style.borderBottomWidth = box.style.borderLeftWidth = box.style.borderRightWidth = new StyleFloat(1f); box.style.borderTopColor = box.style.borderBottomColor = box.style.borderLeftColor = box.style.borderRightColor = new StyleColor(look.Border); }
            box.Add(k = GoalLabel("", 13f, look.Dim, bold: false)); v = GoalLabel("", 16f, look.Text, bold: true); v.style.marginTop = new StyleLength(2f); box.Add(v);
            return box;
        }
        private VisualElement MakeMoLine(InFmLook look, out Label k, out Label v, float mt) {
            var r = MakeFtRow(); r.style.marginTop = new StyleLength(mt); if (_weblookOn) { Pad(r, 0f, 2f); StyleWebHairlineRow(r, look); }
            k = GoalLabel("", 14.5f, look.Dim, bold: true); k.style.width = new StyleLength(92f); k.style.flexShrink = new StyleFloat(0f);
            v = GoalLabel("", 15f, look.Text, bold: true); v.style.flexGrow = v.style.flexShrink = new StyleFloat(1f);
            r.Add(k); r.Add(v); return r;
        }
        private Button MoBtn(string txt, InFmLook look, Action onDown, float left) {
            var b = new Button { text = txt, pickingMode = PickingMode.Position };
            b.style.fontSize = new StyleLength(15f); b.style.color = new StyleColor(look.Dim); b.style.backgroundColor = new StyleColor(look.CloseBg);
            b.style.width = b.style.height = new StyleLength(22f); b.style.marginLeft = new StyleLength(left);
            b.style.paddingLeft = b.style.paddingRight = b.style.paddingTop = b.style.paddingBottom = new StyleLength(0f);
            b.style.borderTopWidth = b.style.borderBottomWidth = b.style.borderLeftWidth = b.style.borderRightWidth = new StyleFloat(1f);
            b.style.borderTopColor = b.style.borderBottomColor = b.style.borderLeftColor = b.style.borderRightColor = new StyleColor(look.Border);
            Try(() => b.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter)); Round(b, 4f);
            if (_haveFont) Try(() => b.style.unityFontDefinition = new StyleFontDefinition(_font));
            var down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(InFmCost.Bind<PointerDownEvent>(_ => onDown()));
            b.RegisterCallback(down, TrickleDown.TrickleDown); _moHover.Add(down); MoHover(b, v => _moBtnHot = v);
            return b;
        }
        private void MoHover(VisualElement e, Action<bool> set) {
            var en = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(InFmCost.Bind<PointerEnterEvent>(_ => set(true)));
            var lv = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(InFmCost.Bind<PointerLeaveEvent>(_ => set(false)));
            e.RegisterCallback(en, TrickleDown.NoTrickleDown); e.RegisterCallback(lv, TrickleDown.NoTrickleDown); _moHover.Add(en); _moHover.Add(lv);
        }
        private void TickMonthMouse() {
            if (_moCard == null) return;
            if (_moMinAsk) { _moMinAsk = false; _moMin = !_moMin; ApplyMonthMin(); SaveMonthPlace(); }
            if (_moCloseAsk) { _moCloseAsk = false; _moClosedKey = _moActive?.Key; Plugin.L.LogInfo("In-FM month (lab): closed by ×."); DismissInFmMonth(); return; }
            if (!_moDragging && _moVisible && Environment.TickCount - _moFitAt > 500) { _moFitAt = Environment.TickCount; FitMonthOnScreen(); }
            if (!_moHdrHot && !_moDragging && !_moLmbWas) return;
            bool lmb = IsDown(VkLButton) && GameHasFocus();
            float w = _moBuiltSeason ? MoSeasonW : MoMonthW, defR = DefaultMonthRight(w), defT = _moBuiltSeason ? MoSeasonTopY : MoMonthTopY;
            if (lmb && !_moLmbWas && _moHdrHot && !_moBtnHot && !_monthSize.Placing && GetCursorPos(out var p))
            { _moDragging = true; _moDragFrom = p; _moDragRight = _moRight >= 0 ? _moRight : defR; _moDragTop = _moTop >= 0 ? _moTop : defT; }
            else if (lmb && _moDragging && GetCursorPos(out var q)) {
                float k = PpPanelScale(), refW = Screen.width / k, refH = Screen.height / k;
                _moRight = Mathf.Clamp(_moDragRight - (q.X - _moDragFrom.X) / k, 0f, Mathf.Max(0f, refW - w));
                _moTop = Mathf.Clamp(_moDragTop + (q.Y - _moDragFrom.Y) / k, 0f, Mathf.Max(0f, refH - 60f));
                if (_sevenId != null)
                {
                    _moRight = SnapOverlayAxis(_moRight, 0f, refW - w, 12f / k);
                    float cardH = _moCard?.worldBound.height ?? 60f;
                    _moTop = SnapOverlayAxis(_moTop, 0f, refH - Mathf.Max(60f, cardH), 12f / k);
                }
                ApplyMonthPlace();
            } else if (!lmb && _moDragging) { _moDragging = false; SaveMonthPlace(); }
            _moLmbWas = lmb;
        }
        private float DefaultMonthRight(float w) => _moBuiltSeason ? Mathf.Max(0f, (Screen.width / PpPanelScale() - w) * 0.5f) : RightBesidePp(MoRightX, w);
        private void ApplyMonthPlace() {
            if (_moCard == null) return;
            float k = PpPanelScale(), refW = Screen.width / k, refH = Screen.height / k, w = _moBuiltSeason ? MoSeasonW : MoMonthW;
            if (_moRight >= 0) _moRight = Mathf.Clamp(_moRight, 0f, Mathf.Max(0f, refW - w));
            if (_moTop >= 0) _moTop = Mathf.Clamp(_moTop, 0f, Mathf.Max(0f, refH - 60f));
            _moCard.style.right = new StyleLength(_moRight >= 0 ? _moRight : DefaultMonthRight(w));
            _moCard.style.top = new StyleLength(_moTop >= 0 ? _moTop : (_moBuiltSeason ? MoSeasonTopY : MoMonthTopY));
        }
        private void FitMonthOnScreen() {
            if (_moCard == null) return;
            float h = _moCard.layout.height; if (float.IsNaN(h) || h <= 0f) return;
            float refH = Screen.height / PpPanelScale(), top = _moTop >= 0 ? _moTop : (_moBuiltSeason ? MoSeasonTopY : MoMonthTopY);
            if (top + h > refH) { _moTop = Mathf.Max(0f, refH - h - 12f); ApplyMonthPlace(); }
        }
        private void ApplyMonthMin() {
            if (_moMinBtn != null) _moMinBtn.text = _moMin ? "+" : "–";
            if (_moBody != null) _moBody.style.display = new StyleEnum<DisplayStyle>(_moMin ? DisplayStyle.None : DisplayStyle.Flex);
        }
        private void LoadMonthPlace() {
            _moPlaceLoaded = true;
            try {
                if (!File.Exists(MoPlacePath)) return;
                var w = File.ReadAllText(MoPlacePath).Trim().Split(' ');
                if (w.Length >= 2 && float.TryParse(w[0], NumberStyles.Float, CultureInfo.InvariantCulture, out var r) && float.TryParse(w[1], NumberStyles.Float, CultureInfo.InvariantCulture, out var t)) { _moRight = r; _moTop = t; }
                if (w.Length >= 3) _moMin = w[2] == "min";
            } catch (Exception) { }
        }
        private void SaveMonthPlace() {
            try {
                float w = _moBuiltSeason ? MoSeasonW : MoMonthW, r = _moRight >= 0 ? _moRight : DefaultMonthRight(w), t = _moTop >= 0 ? _moTop : (_moBuiltSeason ? MoSeasonTopY : MoMonthTopY);
                File.WriteAllText(MoPlacePath, r.ToString("0", CultureInfo.InvariantCulture) + " " + t.ToString("0", CultureInfo.InvariantCulture) + (_moMin ? " min" : "") + _monthSize.PlaceTail());
            } catch (Exception) { }
        }
        private void SetMonthVisible(bool on) {
            if (_moCard == null || _moVisible == on) return;
            _moVisible = on; if (!on) _moCardHot = _moHdrHot = _moBtnHot = _moDragging = _moLmbWas = false;
            _moCard.style.display = new StyleEnum<DisplayStyle>(on ? DisplayStyle.Flex : DisplayStyle.None);
        }
        private void DismissInFmMonth() { _moActive = null; SetMonthVisible(false); }
        private void DestroyMonthDocument(string why) {
            bool had = _moObject != null; _moVisible = false;
            try { if (_moObject != null) UnityEngine.Object.Destroy(_moObject); } catch (Exception) { }
            try { if (_moSettings != null) UnityEngine.Object.Destroy(_moSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM month (lab): removed (" + why + ").");
            _moObject = null; _moSettings = null; _moCard = _moBody = _moFaceBox = _moFaceFallback = null;
            _moFaceImg = null; _moMinBtn = null; _moHover.Clear(); _moCardHot = _moHdrHot = _moBtnHot = _moDragging = _moLmbWas = false;
        }
        private void HideInFmMonth(string why) {
            _moActive = null; DestroyMonthDocument(why);
            if (_moFaceTex != null) { try { UnityEngine.Object.Destroy(_moFaceTex); } catch (Exception) { } _moFaceTex = null; }
        }
        private void LogInFmMonthMinute(DateTime now) {
            if (_moLogAt == DateTime.MinValue) { _moLogAt = now; return; }
            if ((now - _moLogAt).TotalSeconds < 60) return;
            if (_monthOn && _moFrames > 0) {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM month (lab) last minute: frames {_moFrames}, shown {_moShownFrames}, our work avg {_moTicks * 1e6 / f / _moFrames:0.0} µs/frame, worst {_moTicksMax * 1000.0 / f:0.00} ms, build {(_moCreateMs < 0 ? "-" : _moCreateMs.ToString("0.0"))} ms.");
            }
            _moLogAt = now; _moTicks = _moTicksMax = _moFrames = _moShownFrames = 0;
        }
    }
}
