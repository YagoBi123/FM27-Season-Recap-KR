using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Threading.Tasks;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-scorer-v1 (LAB, default OFF): goal-scorer spotlight card drawn inside FM27 after our team scores.
    /// Enabled via <c>[Lab] InFmScorer</c> or <c>scorer</c> in <c>BepInEx\config\yagobi-infm.txt</c>.
    /// Pre-decodes starting XI faces at kick-off so zero disk I/O runs when a goal happens.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private sealed record FacePreloadBatch(string Home, string Away, List<(string Name, ArtworkImage Image, ArtworkPixels Pixels, Exception Error)> Results);
        private const float ScorerWidth = 470f, ScorerPhotoSize = 96f, ScorerSideX = 24f, ScorerBarMaxW = 280f;
        private const double ScorerFadeIn = 0.25, ScorerFadeOut = 0.50, ScorerTotal = 6.50, ScorerAfterGoalDelay = 1.20, ScorerIncidentWaitMax = 8.0;

        private GameObject _scorerObject;
        private PanelSettings _scorerSettings;
        private VisualElement _scorerHolder, _scorerCard, _scorerMainRow, _scorerDetails, _scorerTopBand, _scorerNoPill, _scorerPhotoBox, _scorerPhoto, _scorerSilhouette, _scorerBarTrack, _scorerBarFill;
        private Label _scorerNo, _scorerName, _scorerMatchVal, _scorerRatingVal, _scorerSeasonVal, _scorerXgLine, _scorerFoldLbl;
        private bool _scorerBuiltThin;
        private Button _scorerClose;
        private Il2CppSystem.Action _scorerCloseHandler;
        private readonly List<object> _scorerHover = new();
        private bool _scorerHot, _scorerLmbWasDown, _scorerDismissAsk;

        private readonly LiveMatch.PlayerSnap[] _scorerMenBuf = new LiveMatch.PlayerSnap[24];
        private readonly Dictionary<string, Texture2D> _scorerFaces = new(StringComparer.OrdinalIgnoreCase);
        private readonly List<Texture2D> _scorerOwnedTextures = new();
        private Task<FacePreloadBatch> _scorerPreloadTask;
        private List<(string Name, ArtworkImage Image, ArtworkPixels Pixels, Exception Error)> _scorerUploadQueue;
        private int _scorerUploadIndex, _scorerLastMenCount, _scorerErrCount, _scorerHs = -1, _scorerAs = -1, _scorerOurIncFloor;
        private DateTime _scorerNextPreloadTry = DateTime.MinValue, _scorerNextLook = DateTime.MinValue, _scorerRetryAt = DateTime.MinValue;
        private DateTime _scorerGoalAt = DateTime.MinValue, _scorerShownAt = DateTime.MinValue, _scorerLogAt = DateTime.MinValue;
        private bool _scorerPreloadDone, _scorerBroken, _scorerShowing, _scorerPendingGoal, _scorerPendingHome;
        private string _scorerBuiltPlace, _scorerHomeRaw, _scorerAwayRaw, _scorerActiveName, _scorerErrMatch;
        private float _scorerAppliedY = -1f, _scorerLastOpacity = -1f, _scorerBarWidth = -1f;
        private string _scorerNoCache, _scorerNameCache, _scorerMatchCache, _scorerRatingCache, _scorerSeasonCache, _scorerXgCache;
        private long _scorerTicks, _scorerTicksMax, _scorerFrames, _scorerUpdates, _scorerShownFrames;
        private double _scorerCreateMs = -1;

        private bool IsInFmScorerShowing => _scorerOn && _scorerShowing;

        private void TickInFmScorer()
        {
            var now = DateTime.UtcNow;
            if (!_scorerOn) { if (_scorerObject != null || _scorerOwnedTextures.Count > 0) HideInFmScorer("off"); return; }
            if (!CanRunInFmPiece("scorer", now, ref _scorerBroken, ref _scorerErrMatch, ref _scorerErrCount, ref _scorerRetryAt)) return;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _scorerFrames++;
                PumpScorerFaceUploads();
                if (_scorerDismissAsk) { _scorerDismissAsk = false; DismissInFmScorer(); }
                else if (_scorerShowing && (_scorerHot || _scorerLmbWasDown))
                {
                    bool lmbDown = IsDown(VkLButton) && GameHasFocus();
                    if (_scorerHot && _scorerLmbWasDown && !lmbDown) { _scorerHot = _scorerLmbWasDown = false; DismissInFmScorer(); }
                    else _scorerLmbWasDown = lmbDown;
                }

                var card = LiveMatch.CardNow;
                if (card == null) { if (_scorerObject != null || _scorerOwnedTextures.Count > 0) HideInFmScorer("no live match"); _scorerHomeRaw = _scorerAwayRaw = null; _scorerHs = _scorerAs = -1; _scorerPendingGoal = false; return; }
                var raw = card.Value; string scMk = raw.Home + "|" + raw.Away;
                if (((_moveOn || _uiThin) && !_moveBroken) && _scorerObject != null) _mvScorer.Tick(this, scMk, _scorerShowing, DismissInFmScorer);
                if (_open)
                {
                    if (_scorerShowing) DismissInFmScorer();
                    _scorerPendingGoal = false;
                    if (now >= _scorerNextLook) { _scorerNextLook = now.AddMilliseconds(250); InspectInFmScorer(now, HoldForSpoiler(now, raw), quiet: true); }
                    return;
                }

                bool withBar = _barOn && _barPlace == _scorerPlace, withGoal = _igOn && _igPlace == _scorerPlace;
                float wantY = _scorerPlace == "bl" ? (withGoal ? 234f : 144f) : (withBar ? 150f : 106f) + (withGoal ? 90f : 0f);
                if (_scorerObject == null || _scorerBuiltPlace != _scorerPlace || _scorerBuiltThin != (_uiThin && !_moveBroken))
                {
                    if (_scorerObject != null) DestroyScorerDocument("place changed");
                    BuildInFmScorer(wantY);
                }
                else if (Math.Abs(wantY - _scorerAppliedY) > 0.5f && !(((_moveOn || _uiThin) && !_moveBroken) && _mvScorer.HasCustomPos))
                {
                    _scorerAppliedY = wantY;
                    if (_scorerPlace == "bl") _scorerHolder.style.bottom = wantY; else _scorerHolder.style.top = wantY;
                }
                if (now >= _scorerNextLook) { _scorerNextLook = now.AddMilliseconds(250); InspectInFmScorer(now, HoldForSpoiler(now, raw), quiet: false); }
                AnimateInFmScorer(now);
            }
            catch (Exception e)
            {
                OnInFmPieceError("scorer", e, now, ref _scorerBroken, ref _scorerErrMatch, ref _scorerErrCount, ref _scorerRetryAt);
                HideInFmScorer("error");
            }
            finally
            {
                try { long spent = Stopwatch.GetTimestamp() - t0; _scorerTicks += spent; if (spent > _scorerTicksMax) _scorerTicksMax = spent; LogInFmScorerMinute(now); }
                catch (Exception) { }
            }
        }

        private void ResetScorerMatch(string home, string away)
        {
            _scorerHomeRaw = home; _scorerAwayRaw = away; _scorerHs = _scorerAs = -1;
            _scorerOurIncFloor = _scorerLastMenCount = _scorerUploadIndex = 0;
            _scorerPendingGoal = _scorerPreloadDone = false;
            _scorerPreloadTask = null; _scorerUploadQueue = null; _scorerNextPreloadTry = DateTime.MinValue;
            _scorerFacesHeld = false; ClearScorerFaces(); DismissInFmScorer();
        }

        private void InspectInFmScorer(DateTime now,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c, bool quiet)
        {
            if (c.Home != _scorerHomeRaw || c.Away != _scorerAwayRaw) ResetScorerMatch(c.Home, c.Away);
            if (_scorerPreloadTask == null && _scorerUploadQueue == null && now >= _scorerNextPreloadTry)
                TryStartScorerFacePreload(now, c.Home, c.Away, null);

            int hs = Whole(c.Hs), @as = Whole(c.As);
            if (quiet || IsHalfTimePeriod(c.Period) || IsFullTimePeriod(c.Period))
            {
                if (_scorerShowing) DismissInFmScorer();
                _scorerPendingGoal = false;
                if (hs >= 0) _scorerHs = hs;
                if (@as >= 0) _scorerAs = @as;
                _scorerOurIncFloor = LiveMatch.LastGoalNow(c.MineHome)?.Count ?? _scorerOurIncFloor;
                return;
            }
            if (_scorerHs < 0 || _scorerAs < 0) { if (hs >= 0 && @as >= 0) { _scorerHs = hs; _scorerAs = @as; _scorerOurIncFloor = LiveMatch.LastGoalNow(c.MineHome)?.Count ?? 0; } return; }
            if (hs < 0 || @as < 0) return;
            if (hs < _scorerHs || @as < _scorerAs)
            {
                _scorerPendingGoal = false; if (_scorerShowing) DismissInFmScorer();
                _scorerHs = hs; _scorerAs = @as;
                _scorerOurIncFloor = Math.Min(_scorerOurIncFloor, LiveMatch.LastGoalNow(c.MineHome)?.Count ?? (c.MineHome ? hs : @as));
                return;
            }
            if (hs > _scorerHs || @as > _scorerAs)
            {
                bool homeScored = (hs - _scorerHs) >= (@as - _scorerAs) && hs > _scorerHs;
                bool ours = homeScored == c.MineHome;
                int prevOur = c.MineHome ? _scorerHs : _scorerAs;
                _scorerHs = hs; _scorerAs = @as;
                if (!ours) { _scorerPendingGoal = false; return; }
                _scorerOurIncFloor = Math.Max(_scorerOurIncFloor, prevOur);
                _scorerPendingGoal = true; _scorerPendingHome = homeScored; _scorerGoalAt = now;
            }

            if (_scorerPendingGoal)
            {
                double waited = (now - _scorerGoalAt).TotalSeconds;
                if (waited > ScorerIncidentWaitMax) { _scorerPendingGoal = false; return; }
                if (_igOn && _igPlace == _scorerPlace && waited < ScorerAfterGoalDelay) return;
                var info = LiveMatch.LastGoalNow(_scorerPendingHome);
                if (info.HasValue && IsMatchFinished(info.Value.Done, c.Period, c.Min)) { _scorerPendingGoal = false; if (_scorerShowing) DismissInFmScorer(); return; }
                if (info.HasValue && info.Value.Count > _scorerOurIncFloor && !string.IsNullOrWhiteSpace(info.Value.Scorer))
                {
                    _scorerOurIncFloor = info.Value.Count; _scorerPendingGoal = false;
                    if (!info.Value.OwnGoal && !(((_moveOn || _uiThin) && !_moveBroken) && _mvScorer.IsClosed(c.Home + "|" + c.Away))) ShowInFmScorer(now, info.Value.Scorer.Trim());
                }
                else if (waited > 3.0)
                {
                    // goal-fj-v1 (PC ce9451ef: goals 2 and 3 never got a scorer card, FM's list stayed at 1 in the DLL while the
                    // app's feed named the scorer): take the newest fj item within 3 minutes of the clock, once per match minute.
                    var lm = LiveMatch.MatchNow;
                    var fj = lm == null ? null : InFmFjStore.LatestFor(lm.date + "|" + lm.home + "|" + lm.away, _scorerGoalAt.AddSeconds(-2));
                    int clk = FirstMinuteNumber(CardMinute(c.Min))   /* plain minute: the feed writes 45+5′ as 50 */;
                    if (fj != null && !string.IsNullOrWhiteSpace(fj.Who) && clk >= 0 && Math.Abs(fj.T - clk) <= 3 && fj.Mid + "|" + fj.T != _scorerFjUsed)
                    {
                        _scorerFjUsed = fj.Mid + "|" + fj.T; _scorerPendingGoal = false;
                        Plugin.L.LogInfo($"In-FM scorer (lab): name from fj feed {fj.T}′ (FM list {(info.HasValue ? "count " + info.Value.Count + " floor " + _scorerOurIncFloor : "none")}).");
                        if (!(((_moveOn || _uiThin) && !_moveBroken) && _mvScorer.IsClosed(c.Home + "|" + c.Away))) ShowInFmScorer(now, fj.Who.Trim());
                    }
                }
            }
            else if (_scorerShowing && !string.IsNullOrEmpty(_scorerActiveName)) PopulateScorerStats(_scorerActiveName);
        }

        private string _scorerFjUsed;

        private void TryStartScorerFacePreload(DateTime now, string home, string away, string extraName)
        {
            int count = LiveMatch.CopyOurMen(_scorerMenBuf);
            if (_scorerPreloadDone && extraName == null && count == _scorerLastMenCount) { _scorerNextPreloadTry = now.AddSeconds(2); return; }
            _scorerLastMenCount = count;
            var requests = new List<(string Name, ArtworkImage Image)>(Math.Max(4, count + 1));
            for (int i = 0; i < count; i++)
            {
                string nm = _scorerMenBuf[i].Name?.Trim();
                if (!string.IsNullOrEmpty(nm) && !_scorerFaces.ContainsKey(nm) && LiveHub.FaceByName(nm) is { } img) requests.Add((nm, img));
            }
            if (!string.IsNullOrEmpty(extraName) && !_scorerFaces.ContainsKey(extraName) && LiveHub.FaceByName(extraName) is { } eimg) requests.Add((extraName, eimg));
            if (requests.Count == 0) { _scorerNextPreloadTry = now.AddSeconds(_scorerFaces.Count > 0 ? 2 : 1); return; }
            _scorerPreloadDone = true; _scorerNextPreloadTry = now.AddSeconds(2);
            _scorerPreloadTask = Task.Run(() =>
            {
                var results = new List<(string Name, ArtworkImage Image, ArtworkPixels Pixels, Exception Error)>(requests.Count);
                for (int i = 0; i < requests.Count; i++)
                {
                    var (nm, img) = requests[i];
                    try
                    {
                        using (DiskWrites.Forbid(PanelRead.Reason))
                        {
                            if (img.Bytes == null) throw new InvalidDataException("Face bytes unavailable.");
                            Plugin.LoadArtworkDecoder();
                            results.Add((nm, img, ArtworkPixels.Decode(img, 192), null));
                        }
                    }
                    catch (Exception e) { results.Add((nm, img, null, e.GetBaseException())); }
                }
                return new FacePreloadBatch(home, away, results);
            });
        }

        private void PumpScorerFaceUploads()
        {
            if (_scorerPreloadTask != null && _scorerPreloadTask.IsCompleted)
            {
                var task = _scorerPreloadTask; _scorerPreloadTask = null;
                if (!task.IsFaulted && !task.IsCanceled)
                {
                    var batch = task.GetAwaiter().GetResult();
                    if (batch != null && batch.Home == _scorerHomeRaw && batch.Away == _scorerAwayRaw && batch.Results.Count > 0)
                    { _scorerUploadQueue = batch.Results; _scorerUploadIndex = 0; }
                }
            }
            if (_scorerUploadQueue == null) return;
            if (_scorerUploadIndex >= _scorerUploadQueue.Count) { _scorerUploadQueue = null; return; }
            var item = _scorerUploadQueue[_scorerUploadIndex++];
            var tex = UploadPicture(item.Image, item.Pixels, item.Error);
            if (tex == null) return;
            _scorerOwnedTextures.Add(tex); _scorerFaces[item.Name] = tex;
            string shortNm = ShortPerson(item.Name);
            if (shortNm.Length > 0 && !_scorerFaces.ContainsKey(shortNm)) _scorerFaces[shortNm] = tex;
            if (_scorerShowing && _scorerPhoto != null && !string.IsNullOrEmpty(_scorerActiveName) && (string.Equals(_scorerActiveName, item.Name, StringComparison.OrdinalIgnoreCase) || string.Equals(ShortPerson(_scorerActiveName), shortNm, StringComparison.OrdinalIgnoreCase)))
            { SetPicture(_scorerPhoto, tex); _scorerPhoto.style.display = DisplayStyle.Flex; _scorerSilhouette.style.display = DisplayStyle.None; }
        }

        private void ShowInFmScorer(DateTime now, string scorerRaw)
        {
            _scorerActiveName = scorerRaw; _scorerShowing = true; _scorerShownAt = now;
            _scorerLastOpacity = -1f; _scorerHot = _scorerLmbWasDown = _scorerDismissAsk = false;
            var edge = _igLook.ResolveClubEdge(TryGetOurClubColor());
            _scorerCard.style.borderLeftColor = new StyleColor(edge);
            _scorerBarFill.style.backgroundColor = new StyleColor(edge);
            _scorerTopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.40f));
            _scorerNoPill.style.backgroundColor = new StyleColor(_weblookOn ? new Color(0f, 0f, 0f, 0f) : new Color(edge.r, edge.g, edge.b, 0.18f));
            var pCol = _weblookOn ? _igLook.Border : new Color(edge.r, edge.g, edge.b, 0.65f);
            _scorerPhotoBox.style.borderTopColor = _scorerPhotoBox.style.borderRightColor = _scorerPhotoBox.style.borderBottomColor = _scorerPhotoBox.style.borderLeftColor = new StyleColor(pCol);
            if (!_scorerFaces.TryGetValue(scorerRaw, out var faceTex)) _scorerFaces.TryGetValue(ShortPerson(scorerRaw), out faceTex);
            if (faceTex == null && _scorerPreloadTask == null && _scorerUploadQueue == null) TryStartScorerFacePreload(now, _scorerHomeRaw, _scorerAwayRaw, scorerRaw);
            if (faceTex != null) SetPicture(_scorerPhoto, faceTex);
            _scorerPhoto.style.display = faceTex != null ? DisplayStyle.Flex : DisplayStyle.None;
            _scorerSilhouette.style.display = faceTex == null ? DisplayStyle.Flex : DisplayStyle.None;
            PopulateScorerStats(scorerRaw);
            bool scFold = ((_moveOn || _uiThin) && !_moveBroken) && _mvScorer.Folded;
            if (_scorerBuiltThin && _scorerMainRow != null) _scorerMainRow.style.display = scFold ? DisplayStyle.None : DisplayStyle.Flex;
            else if (scFold) { _scorerPhotoBox.style.display = DisplayStyle.None; _scorerDetails.style.display = DisplayStyle.None; }
            _scorerCard.style.opacity = new StyleFloat(0f); _scorerCard.style.display = DisplayStyle.Flex;
        }

        private void PopulateScorerStats(string scorerRaw)
        {
            int count = LiveMatch.CopyOurMen(_scorerMenBuf), idx = -1;
            string shortTarget = ShortPerson(scorerRaw);
            for (int i = 0; i < count; i++)
            {
                string nm = _scorerMenBuf[i].Name?.Trim() ?? "";
                if (string.Equals(nm, scorerRaw, StringComparison.OrdinalIgnoreCase)
                    || (shortTarget.Length > 0 && string.Equals(ShortPerson(nm), shortTarget, StringComparison.OrdinalIgnoreCase))) { idx = i; break; }
            }
            string spName = ShortPerson(scorerRaw);
            SetScorerText(_scorerName, ref _scorerNameCache, spName);
            if (_scorerFoldLbl != null) { string ft = "득점 · " + spName; if (_scorerFoldLbl.text != ft) _scorerFoldLbl.text = ft; }
            // Fable FIX-2: season goals / assists from the last full report (read before kick-off) plus this match's.
            var ss = LiveHub.SeasonByName(scorerRaw);
            int mg = idx >= 0 ? Math.Max(1, _scorerMenBuf[idx].Goals) : 1, ma = idx >= 0 ? Math.Max(0, _scorerMenBuf[idx].Assists) : 0;
            if (_scorerSeasonVal?.parent != null) _scorerSeasonVal.parent.style.display = (!InFmCfg.HasJson || InFmCfg.GetBool("scorer", "season", true)) ? DisplayStyle.Flex : DisplayStyle.None;
            SetScorerText(_scorerSeasonVal, ref _scorerSeasonCache, ss.HasValue ? ScoreText(ss.Value.Goals + mg) + " / " + ScoreText(ss.Value.Assists + ma) : "- / -");
            if (idx < 0)
            {
                SetScorerText(_scorerNo, ref _scorerNoCache, "#-"); SetScorerText(_scorerMatchVal, ref _scorerMatchCache, "1골 · 0도움");
                SetScorerText(_scorerRatingVal, ref _scorerRatingCache, "-"); SetScorerText(_scorerXgLine, ref _scorerXgCache, "xG -  ·  슈팅 - / 유효 -");
                SetScorerBarRatio(0.65f); return;
            }
            var m = _scorerMenBuf[idx];
            SetScorerText(_scorerNo, ref _scorerNoCache, m.No > 0 ? "#" + ScoreText(m.No) : "#-");
            SetScorerText(_scorerMatchVal, ref _scorerMatchCache, ScoreText(Math.Max(1, m.Goals)) + "골 · " + ScoreText(Math.Max(0, m.Assists)) + "도움");
            SetScorerText(_scorerRatingVal, ref _scorerRatingCache, m.Rating > 0f ? m.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "-");
            if (_weblookOn) { byte rt = RatingColorTier(m.Rating); _scorerRatingVal.style.backgroundColor = new StyleColor(RatingPillBg(rt)); _scorerRatingVal.style.color = new StyleColor(rt == 0 ? _igLook.Dim : Color.white); Round(_scorerRatingVal, 3f); Pad(_scorerRatingVal, rt == 0 ? 0f : 6f, 1f); }
            string xg = m.Xg >= 0f ? m.Xg.ToString("0.00", CultureInfo.InvariantCulture) : "-";
            SetScorerText(_scorerXgLine, ref _scorerXgCache,
                "xG " + xg + "  ·  슈팅 " + (m.Shots >= 0 ? ScoreText(m.Shots) : "-") + " / 유효 " + (m.OnTarget >= 0 ? ScoreText(m.OnTarget) : "-"));
            SetScorerBarRatio(m.Rating > 0f ? m.Rating / 10f : m.Shots > 0 && m.OnTarget >= 0 ? m.OnTarget / (float)m.Shots : 0.65f);
        }

        private void SetScorerBarRatio(float ratio)
        {
            float w = Mathf.Round(Mathf.Clamp01(ratio) * ScorerBarMaxW);
            if (w != _scorerBarWidth) { _scorerBarWidth = w; _scorerBarFill.style.width = w; }
        }

        private void AnimateInFmScorer(DateTime now)
        {
            if (!_scorerShowing) return;
            double age = (now - _scorerShownAt).TotalSeconds;
            if (age >= ScorerTotal) { DismissInFmScorer(); return; }
            _scorerShownFrames++;
            float a = age < ScorerFadeIn ? (float)(age / ScorerFadeIn) : age > ScorerTotal - ScorerFadeOut ? (float)((ScorerTotal - age) / ScorerFadeOut) : 1f;
            float q = a >= 1f ? 1f : Mathf.Round(Mathf.Clamp01(a) * 20f) / 20f;
            if (q != _scorerLastOpacity) { _scorerLastOpacity = q; _scorerCard.style.opacity = new StyleFloat(q); }
        }

        private void DismissInFmScorer()
        {
            _scorerShowing = false; _scorerActiveName = null; _scorerHot = _scorerLmbWasDown = _scorerDismissAsk = false; _mvScorer.ClearHot();
            if (_scorerCard != null && _scorerCard.style.display != DisplayStyle.None) _scorerCard.style.display = DisplayStyle.None;
        }

        private void BuildInFmScorer(float offsetY)
        {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFmScorer", 2.04f, out var own);
            _scorerObject = host; _scorerSettings = own; _scorerBuiltPlace = _scorerPlace; _scorerAppliedY = offsetY;
            root.pickingMode = PickingMode.Ignore;

            var look = _igLook; var edge = look.ResolveClubEdge(TryGetOurClubColor());
            _scorerHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerHolder.style.position = Position.Absolute;
            _scorerHolder.style.alignItems = new StyleEnum<Align>(_scorerPlace == "tc" ? Align.Center : _scorerPlace == "tr" ? Align.FlexEnd : Align.FlexStart);
            if (_scorerPlace == "bl") { _scorerHolder.style.left = ScorerSideX; _scorerHolder.style.bottom = offsetY; }
            else if (_scorerPlace == "tr") { _scorerHolder.style.right = ScorerSideX; _scorerHolder.style.top = offsetY; }
            else { _scorerHolder.style.left = 0f; _scorerHolder.style.right = 0f; _scorerHolder.style.top = offsetY; }

            bool thin = _scorerBuiltThin = _uiThin && !_moveBroken;
            float minFs = 12f / PpPanelScale(), photoSz = thin ? 100f : ScorerPhotoSize;
            _scorerCard = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerCard.style.display = DisplayStyle.None; _scorerCard.style.width = (_weblookOn ? 500f : ScorerWidth) * InFmCfg.ScaleFactor("scorer");
            _scorerCard.style.flexDirection = thin ? FlexDirection.Column : FlexDirection.Row;
            if (!thin) _scorerCard.style.alignItems = new StyleEnum<Align>(Align.Center);
            StyleWebCard(_scorerCard, look, edge, _weblookOn ? 6f : 5f, _weblookOn ? 3f : 8f);
            if (_clip) _scorerCard.style.overflow = _hidden;
            Pad(_scorerCard, _weblookOn ? 14f : 12f, thin ? 9f : (_weblookOn ? 10f : 11f));
            _scorerTopBand = new VisualElement { pickingMode = PickingMode.Ignore }; _scorerTopBand.style.position = Position.Absolute; _scorerTopBand.style.left = _scorerTopBand.style.right = _scorerTopBand.style.top = new StyleLength(0f); _scorerTopBand.style.height = new StyleLength(2f);
            _scorerTopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.40f)); if (_weblookOn || thin) _scorerTopBand.style.display = DisplayStyle.None; _scorerCard.Add(_scorerTopBand);

            _scorerPhotoBox = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerPhotoBox.style.width = _scorerPhotoBox.style.height = photoSz;
            _scorerPhotoBox.style.marginRight = 12f; _scorerPhotoBox.style.flexShrink = new StyleFloat(0f);
            _scorerPhotoBox.style.backgroundColor = new StyleColor(look.CloseBg);
            _scorerPhotoBox.style.borderTopWidth = _scorerPhotoBox.style.borderRightWidth = _scorerPhotoBox.style.borderBottomWidth = _scorerPhotoBox.style.borderLeftWidth = new StyleFloat(1f);
            _scorerPhotoBox.style.borderTopColor = _scorerPhotoBox.style.borderRightColor = _scorerPhotoBox.style.borderBottomColor = _scorerPhotoBox.style.borderLeftColor = new StyleColor(look.Border);
            if (_clip) _scorerPhotoBox.style.overflow = _hidden;
            Round(_scorerPhotoBox, _weblookOn ? 3f : 6f);
            try { _scorerPhoto = new Image(); } catch (Exception) { _scorerPhoto = new VisualElement(); }
            _scorerPhoto.pickingMode = PickingMode.Ignore; _scorerPhoto.style.width = _scorerPhoto.style.height = photoSz; _scorerPhoto.style.display = DisplayStyle.None;
            _scorerPhotoBox.Add(_scorerPhoto); _scorerPhotoBox.Add(_scorerSilhouette = BuildScorerSilhouette(look));
            if (thin) _scorerSilhouette.style.width = _scorerSilhouette.style.height = photoSz;

            var body = new VisualElement { pickingMode = PickingMode.Ignore };
            body.style.flexDirection = FlexDirection.Column; body.style.flexGrow = body.style.flexShrink = new StyleFloat(1f); body.style.minWidth = 0f;

            var topRow = new VisualElement { pickingMode = PickingMode.Ignore };
            topRow.style.flexDirection = FlexDirection.Row; topRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            if (thin) { var kTag = GoalLabel("득점", Mathf.Max(12f, minFs), look.Dim, bold: true); kTag.style.marginRight = new StyleLength(6f); kTag.style.flexShrink = new StyleFloat(0f); topRow.Add(kTag); }
            _scorerNoPill = new VisualElement { pickingMode = PickingMode.Ignore }; _scorerNoPill.style.marginRight = new StyleLength(8f); _scorerNoPill.style.flexShrink = new StyleFloat(0f);
            _scorerNoPill.style.backgroundColor = new StyleColor(_weblookOn ? new Color(0f, 0f, 0f, 0f) : new Color(edge.r, edge.g, edge.b, 0.18f)); Round(_scorerNoPill, _weblookOn ? 0f : 4f); Pad(_scorerNoPill, _weblookOn ? 0f : 6f, _weblookOn ? 0f : 1f);
            _scorerNo = GoalLabel("#-", thin ? Mathf.Max(_weblookOn ? 16.5f : 19.5f, minFs) : (_weblookOn ? 15f : 18f), _weblookOn ? look.Dim : look.Accent, bold: !_weblookOn); _scorerNoPill.Add(_scorerNo);
            _scorerName = GoalLabel("", thin ? Mathf.Max(_weblookOn ? 27f : 23f, minFs + 4f) : (_weblookOn ? 25f : 21f), look.Text, bold: true); _scorerName.style.flexGrow = _scorerName.style.flexShrink = new StyleFloat(1f);
            topRow.Add(_scorerNoPill); topRow.Add(_scorerName);
            if (!thin && !_moveOn) Try(() => { _scorerClose = BuildScorerCloseButton(look); topRow.Add(_scorerClose); });

            var tiles = new VisualElement { pickingMode = PickingMode.Ignore };
            tiles.style.flexDirection = FlexDirection.Row; tiles.style.marginTop = thin ? 5f : 4f;
            tiles.Add(BuildScorerStatCell("이 경기", out _scorerMatchVal, look, accent: true));
            tiles.Add(BuildScorerStatCell("평점", out _scorerRatingVal, look, accent: false));
            tiles.Add(BuildScorerStatCell("시즌 골·도움", out _scorerSeasonVal, look, accent: false));

            _scorerXgLine = GoalLabel("", thin ? Mathf.Max(_weblookOn ? 16f : 19.5f, minFs) : (_weblookOn ? 14.5f : 18f), look.Dim, bold: false); _scorerXgLine.style.marginTop = thin ? 5f : 4f;
            _scorerBarTrack = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerBarTrack.style.width = ScorerBarMaxW; _scorerBarTrack.style.height = 4f; _scorerBarTrack.style.marginTop = 5f;
            _scorerBarTrack.style.backgroundColor = new StyleColor(look.CloseBg); Round(_scorerBarTrack, 2f);
            _scorerBarFill = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerBarFill.style.height = 4f; _scorerBarFill.style.width = 0f; _scorerBarFill.style.backgroundColor = new StyleColor(edge);
            Round(_scorerBarFill, 2f); _scorerBarTrack.Add(_scorerBarFill); if (_weblookOn) _scorerBarTrack.style.display = DisplayStyle.None;

            _scorerDetails = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerDetails.Add(tiles); _scorerDetails.Add(_scorerXgLine); _scorerDetails.Add(_scorerBarTrack);
            body.Add(topRow); body.Add(_scorerDetails);
            _scorerFoldLbl = null; _scorerMainRow = null;
            if (thin)
            {
                _scorerMainRow = new VisualElement { pickingMode = PickingMode.Ignore };
                _scorerMainRow.style.flexDirection = FlexDirection.Row; _scorerMainRow.style.alignItems = new StyleEnum<Align>(Align.Center);
                _scorerMainRow.Add(_scorerPhotoBox); _scorerMainRow.Add(body);
                var bar = _mvScorer.BuildHandleBar(this, _scorerHolder, _scorerCard, look, "득점자", _scorerPlace == "tr", _scorerPlace == "tc" ? 750f : ScorerSideX, offsetY, _weblookOn ? 500f : ScorerWidth,
                    f => { if (_scorerMainRow != null) _scorerMainRow.style.display = f ? DisplayStyle.None : DisplayStyle.Flex; });
                if (bar.childCount > 0 && bar.ElementAt(0) is Label fl) { _scorerFoldLbl = fl; fl.style.fontSize = new StyleLength(Mathf.Max(15f, minFs)); }
                _scorerCard.Add(bar); _scorerCard.Add(_scorerMainRow);
            }
            else
            {
                if (_moveOn) _mvScorer.AttachHeader(this, topRow, _scorerHolder, _scorerCard, look, _scorerPlace == "tr", _scorerPlace == "tc" ? 750f : ScorerSideX, offsetY, ScorerWidth, f => { if (_scorerDetails != null) _scorerDetails.style.display = f ? DisplayStyle.None : DisplayStyle.Flex; if (_scorerPhotoBox != null) _scorerPhotoBox.style.display = f ? DisplayStyle.None : DisplayStyle.Flex; });
                _scorerCard.Add(_scorerPhotoBox); _scorerCard.Add(body);
            }
            _scorerHolder.Add(_scorerCard); root.Add(_scorerHolder);
            _scorerNoCache = _scorerNameCache = _scorerMatchCache = _scorerRatingCache = _scorerSeasonCache = _scorerXgCache = null; _scorerBarWidth = -1f;
            _scorerCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM scorer (lab): built inside FM at '{_scorerPlace}' in {_scorerCreateMs:0.0} ms, {how}.");
        }

        private VisualElement BuildScorerStatCell(string caption, out Label val, InFmLook look, bool accent)
        {
            var box = new VisualElement { pickingMode = PickingMode.Ignore };
            float minFs = 12f / PpPanelScale(), fg = _scorerBuiltThin ? (caption == "평점" ? 0.76f : 1.12f) : 1f;
            box.style.flexDirection = FlexDirection.Column; box.style.flexGrow = new StyleFloat(fg); box.style.flexBasis = new StyleLength(0f); box.style.minWidth = new StyleLength(0f);
            box.style.marginRight = new StyleLength(caption == "시즌 골·도움" ? 0f : 6f); box.style.backgroundColor = new StyleColor(look.CloseBg);
            box.style.borderTopWidth = box.style.borderBottomWidth = box.style.borderLeftWidth = box.style.borderRightWidth = new StyleFloat(1f);
            box.style.borderTopColor = box.style.borderBottomColor = box.style.borderLeftColor = box.style.borderRightColor = new StyleColor(look.Border);
            Round(box, _weblookOn ? 3f : 5f); Pad(box, _scorerBuiltThin ? 6f : (_weblookOn ? 8f : 7f), _scorerBuiltThin ? 4f : 3f);
            box.Add(GoalLabel(caption, _scorerBuiltThin ? Mathf.Max(14.5f, minFs) : (_weblookOn ? 14.5f : 14f), look.Dim, bold: true));
            box.Add(val = GoalLabel("-", _scorerBuiltThin ? Mathf.Max(_weblookOn ? 21.5f : 19.5f, minFs + 1f) : (_weblookOn ? 20f : 18f), accent ? look.Accent : look.Text, bold: true));
            if (_weblookOn) val.style.alignSelf = new StyleEnum<Align>(Align.FlexStart);
            return box;
        }

        private static VisualElement BuildScorerSilhouette(InFmLook look)
        {
            var wrap = new VisualElement { pickingMode = PickingMode.Ignore };
            wrap.style.width = wrap.style.height = ScorerPhotoSize; wrap.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => wrap.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd));
            var head = new VisualElement { pickingMode = PickingMode.Ignore };
            head.style.width = head.style.height = 30f; head.style.marginBottom = 5f; head.style.backgroundColor = new StyleColor(look.OpponentEdge); Round(head, 15f);
            var sh = new VisualElement { pickingMode = PickingMode.Ignore };
            sh.style.width = 62f; sh.style.height = 34f; sh.style.backgroundColor = new StyleColor(look.OpponentEdge); sh.style.borderTopLeftRadius = sh.style.borderTopRightRadius = 24f;
            wrap.Add(head); wrap.Add(sh); return wrap;
        }

        private Button BuildScorerCloseButton(InFmLook look)
        {
            _scorerCloseHandler = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(new Action(() => _scorerDismissAsk = true));
            var c = new Button { text = "×", pickingMode = PickingMode.Position };
            c.style.fontSize = 18f; c.style.color = new StyleColor(look.Dim); c.style.backgroundColor = new StyleColor(look.CloseBg);
            c.style.width = c.style.height = 24f; c.style.marginLeft = 8f;
            c.style.paddingLeft = c.style.paddingRight = c.style.paddingTop = c.style.paddingBottom = 0f;
            c.style.borderTopWidth = c.style.borderBottomWidth = c.style.borderLeftWidth = c.style.borderRightWidth = new StyleFloat(1f);
            c.style.borderTopColor = c.style.borderBottomColor = c.style.borderLeftColor = c.style.borderRightColor = new StyleColor(look.Border);
            Try(() => c.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            Round(c, 5f); if (_haveFont) Try(() => c.style.unityFontDefinition = new StyleFontDefinition(_font));
            c.add_clicked(_scorerCloseHandler);
            var en = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(new Action<PointerEnterEvent>(_ => _scorerHot = true));
            var lv = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(new Action<PointerLeaveEvent>(_ => _scorerHot = false));
            c.RegisterCallback(en, TrickleDown.NoTrickleDown); c.RegisterCallback(lv, TrickleDown.NoTrickleDown);
            _scorerHover.Add(en); _scorerHover.Add(lv); return c;
        }

        private void SetScorerText(Label label, ref string cache, string value)
        {
            value ??= ""; if (value == cache) return;
            cache = value; label.text = NoEmoji(value); _scorerUpdates++;
        }

        private void ClearScorerFaces()
        {
            _scorerFaces.Clear();
            for (int r = 0; r < PpMaxRows; r++) { _ppFaceHas[r] = false; _ppFaceName[r] = null; try { if (_ppFaceImg[r] != null) _ppFaceImg[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); if (_ppFaceIni[r] != null) _ppFaceIni[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex); } catch (Exception) { } }   // Fable S-1: pp rows drop the borrowed faces before they are destroyed
            for (int i = 0; i < _scorerOwnedTextures.Count; i++) try { if (_scorerOwnedTextures[i] != null) UnityEngine.Object.Destroy(_scorerOwnedTextures[i]); } catch (Exception) { }
            _scorerOwnedTextures.Clear();
        }

        private void DestroyScorerDocument(string why)
        {
            bool had = _scorerObject != null;
            try { if (_scorerObject != null) UnityEngine.Object.Destroy(_scorerObject); } catch (Exception) { }
            try { if (_scorerSettings != null) UnityEngine.Object.Destroy(_scorerSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM scorer (lab): removed (" + why + ").");
            _scorerObject = null; _scorerSettings = null;
            _mvScorer.Detach(); _scorerHolder = _scorerCard = _scorerMainRow = _scorerDetails = _scorerTopBand = _scorerNoPill = _scorerPhotoBox = _scorerPhoto = _scorerSilhouette = _scorerBarTrack = _scorerBarFill = null;
            _scorerNo = _scorerName = _scorerMatchVal = _scorerRatingVal = _scorerSeasonVal = _scorerXgLine = _scorerFoldLbl = null;
            _scorerClose = null; _scorerCloseHandler = null; _scorerHover.Clear();
            _scorerHot = _scorerLmbWasDown = _scorerDismissAsk = false; _scorerBuiltPlace = null; _scorerShowing = false;
        }

        // ft-face-hold-v1 (Fable F-1): the FT card borrows these faces, so while it is up they are kept and freed when it goes.
        private bool _scorerFacesHeld;
        private void HideInFmScorer(string why) { DestroyScorerDocument(why); if (_ftActive) _scorerFacesHeld = true; else ClearScorerFaces(); }
        private void ReleaseHeldScorerFaces() { if (!_scorerFacesHeld) return; _scorerFacesHeld = false; if (_scorerObject == null) ClearScorerFaces(); }

        private void LogInFmScorerMinute(DateTime now)
        {
            if (_scorerLogAt == DateTime.MinValue) { _scorerLogAt = now; return; }
            if ((now - _scorerLogAt).TotalSeconds < 60) return;
            if (_scorerOn && _scorerFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM scorer (lab) last minute: frames {_scorerFrames}, shown {_scorerShownFrames}, text updates {_scorerUpdates}, " +
                    $"our work avg {_scorerTicks * 1e6 / f / _scorerFrames:0.0} µs/frame, worst {_scorerTicksMax * 1000.0 / f:0.00} ms, build {(_scorerCreateMs < 0 ? "-" : _scorerCreateMs.ToString("0.0"))} ms.");
            }
            _scorerLogAt = now; _scorerTicks = _scorerTicksMax = _scorerFrames = _scorerUpdates = _scorerShownFrames = 0;
        }
    }
}
