using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// coinpop-v2 (default OFF, word <c>coin</c>): draws Y-coin &amp; fan-support moments inside FM27:
    ///   1. Optional wallet (20 px @1080p) inside the active A card only:
    ///      gold Y coin + wallet count, green border + accumulated '+N' for 3.0 s on gain, then 0.4 s number roll.
    ///   2. A support cards, compact summaries for other traffic. Hover-pause, drag / – / ×.
    ///   3. B support pop, 3 visible seconds before its A. Legacy achievement flash retains
    ///      its 2 s animation and cooldown. Both yield to GOAL and scorer.
    /// Zero win-probability text anywhere; zero cost when 'coin' is off; zero per-frame element allocations.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private enum CoinSkinKind : byte { Base = 0, Fire = 1, Ribbon = 2, Board = 3 }

        private const int CoinMaxActiveCards = 3, CoinMaxQueue = 24, CoinMaxLogsPerMatch = 30;
        // 1080p design pixels. The shared document already multiplies by InFmTextK.
        private static float CoinPx(float px) => px / InFmTextK();
        private static float CoinFs(float px) => Mathf.Max(CoinPx(px), 11.5f / PpPanelScale());
        private static float CoinWidth => Mathf.Max(CoinPx(430f), CoinFs(12f) * 24f);
        // Older partials still reference these names. No element is discovered, anchored or modified.
        private const float CoinChipGapRef = 7.5f;
        private VisualElement _coinFmEl => null;
        private void SetCoinChipVisible(bool show) { }
        private const float CoinSafeTop = 106f, CoinStartY = 176f;
        private static float CoinChipHeight => Mathf.Max(CoinPx(20f), CoinFs(12f) + CoinPx(7f));
        private const double CoinPopSeconds = 3.0;
        private static bool IsCoinSupport(CoinEv ev) =>
            ev.Kind is CoinEvKind.Don or CoinEvKind.BigDon || (ev.Kind == CoinEvKind.Join && ev.Months > 0);
        private static bool IsCoinPop(CoinEv ev) =>
            ev.Kind == CoinEvKind.BigDon || (ev.Kind == CoinEvKind.Join && ev.Months >= InFmCoinStore.PopMonths);
        private const double CoinHoldNormal = 6.0, CoinHoldMiss = 4.0;
        private const double CoinFlashIn = 0.20, CoinFlashOut = 0.20, CoinFlashTotal = 2.00;
        private const double CoinFlashCooldown = 20.0, CoinChipPlusSec = 3.0, CoinChipRollSec = 0.40;

        private static readonly Color CoinBgCol = new(22f / 255f, 22f / 255f, 22f / 255f, 0.96f);       // #161616
        private static readonly Color CoinBorderCol = new(46f / 255f, 46f / 255f, 46f / 255f, 1f);      // #2e2e2e
        private static readonly Color CoinGoldCol = new(242f / 255f, 177f / 255f, 52f / 255f, 1f);      // #f2b134
        private static readonly Color CoinAmountCol = new(251f / 255f, 191f / 255f, 36f / 255f, 1f);     // #fbbf24 (fc-al em)
        private static readonly Color CoinGoldRimCol = new(191f / 255f, 130f / 255f, 22f / 255f, 1f);
        private static readonly Color CoinGreenCol = new(46f / 255f, 204f / 255f, 113f / 255f, 1f);     // #2ecc71
        private static readonly Color CoinGreenTxtCol = new(95f / 255f, 208f / 255f, 139f / 255f, 1f);  // #5fd08b
        private static readonly Color CoinGreyCol = new(90f / 255f, 90f / 255f, 90f / 255f, 1f);        // #5a5a5a
        private static readonly Color CoinPurpleCol = new(184f / 255f, 140f / 255f, 255f / 255f, 1f);   // #b88cff
        private static readonly Color CoinTextCol = new(237f / 255f, 237f / 255f, 237f / 255f, 1f);     // #ededed
        private static readonly Color CoinDimCol = new(0.8f, 0.8f, 0.8f, 1f);      // #ccc
        private static readonly Color CoinJoinCol = new(229f / 255f, 72f / 255f, 77f / 255f, 1f);       // #e5484d (구독 · 가입)
        private static readonly Color CoinDarkInk = new(20f / 255f, 18f / 255f, 14f / 255f, 1f);

        // Shop skin palettes (Section 6 of ref-13: Fire / Ribbon / Board)
        private static readonly Color SkinFireBg = new(38f / 255f, 15f / 255f, 10f / 255f, 0.97f);
        private static readonly Color SkinFireEdgeA = new(255f / 255f, 94f / 255f, 43f / 255f, 1f);     // #ff5e2b
        private static readonly Color SkinFireEdgeB = new(255f / 255f, 174f / 255f, 66f / 255f, 1f);    // #ffae42
        private static readonly Color SkinRibbonBg = new(238f / 255f, 213f / 255f, 152f / 255f, 0.98f); // #eed598
        private static readonly Color SkinRibbonCardEdge = new(230f / 255f, 190f / 255f, 90f / 255f, 1f);
        private static readonly Color SkinRibbonInk = new(32f / 255f, 22f / 255f, 8f / 255f, 1f);
        private static readonly Color SkinBoardBg = new(8f / 255f, 9f / 255f, 8f / 255f, 0.98f);        // #080908
        private static readonly Color SkinBoardEdge = new(255f / 255f, 176f / 255f, 0f / 255f, 1f);     // #ffb000

        // Three value slots in the existing bounded list. The event itself is shared.
        private struct CoinCardEntry
        {
            public CoinEv Ev;
            public double TotalSec, RemainingSec, ShownSec;
        }

        private sealed class CoinCardView
        {
            public VisualElement Card, HeadRow, KindPill, Line1Row, TimerTrack, TimerFill;
            public Label KindLbl, MinLbl, MetaLbl, Pre1Lbl, Hi1Lbl, Post1Lbl, Line2Lbl;
            public Button CloseBtn;
            public CoinBadgeView Badge;
            public VisualElement Gradient;
            public Label Waiting, Replay;
            public string WaitingCache, BoundSet;
            public long BoundId = -1;
            public string BoundLine;
            public int BoundWaiting = -1;
            public CoinEvKind BoundKind;
            public CoinSkinKind BoundSkin;
            public string KindCache, MinCache, MetaCache, Pre1Cache, Hi1Cache, Post1Cache, Line2Cache;
            public float LastTimerPct = -1f, LastAlpha = -1f, LastSlide = -999f;
            public bool Visible, Hovered, MetaHidden;
        }

        private bool _coinReplay;
        private float _coinDraftScale;
        private bool _coinOn, _coinBroken, _coinBuiltThin, _coinRootShown;
        private int _coinErrCount, _coinMatchLogs;
        private string _coinErrMatch, _coinMatchKey, _coinHome, _coinAway;
        private DateTime _coinRetryAt = DateTime.MinValue, _coinLastTick = DateTime.MinValue, _coinLogAt = DateTime.MinValue;

        private GameObject _coinObject;
        private PanelSettings _coinSettings;
        private VisualElement _coinRoot, _coinSafe, _coinStage;
        private int _coinLayoutW, _coinLayoutH;
        private bool _coinLayoutText;

        // 1. Coin Chip fields
        private VisualElement _coinChip, _coinChipBadge;
        private Label _coinWalletLbl, _coinDeltaLbl;
        private string _coinWalletCache, _coinDeltaCache;
        private long _coinSeenWalletVer = -1;
        private int _coinShownWallet = -1, _coinTargetWallet = -1, _coinRollFrom = -1, _coinPlusSum;
        private DateTime _coinPlusUntil = DateTime.MinValue, _coinRollAt = DateTime.MinValue;
        private bool _coinChipVisible, _coinChipGreen, _coinRolling, _coinWalletReady;

        // 2. A Card stack fields
        private VisualElement _coinStackHolder, _coinStackBox, _coinCardsWrap;
        private Label _coinFoldLbl;
        private readonly CoinCardView[] _coinViews = new CoinCardView[CoinMaxActiveCards];
        private readonly List<CoinCardEntry> _coinActive = new(CoinMaxActiveCards);
        private readonly Queue<CoinEv> _coinQueue = new(CoinMaxQueue);
        private readonly List<CoinEv> _coinTakeBuf = new(16); // eight money events + eight memberships
        private readonly List<object> _coinCbs = new(8);
        private long _coinSeenEvId;
        private float _coinStackRight, _coinCardWidth, _coinStackGap, _coinTopLimit;
        private int _coinFoldCount = -1;
        private Action _coinCloseFirst;
        private int _coinHoverTickAt;
        private bool _coinStackVisible;

        // 3. C Flash fields
        private VisualElement _coinFlashHolder, _coinFlashBox, _coinFlashSkinImg, _coinFlashMedalIcon, _coinFlashLedDots;
        private VisualElement _coinPopGlow;
        private CoinBadgeView _coinPopBadge;
        private Label _coinPopTier, _coinPopMessage, _coinPopReplay;
        private string _coinPopSet, _coinPopMessageCache, _coinPopUnitCache;
        private Label _coinFlashPreLbl, _coinFlashHiLbl, _coinFlashUnitLbl;
        private string _coinFlashPreCache, _coinFlashHiCache;
        private CoinEv _cPending, _cActive;
        private double _cElapsed;
        private DateTime _cLastStartedAt = DateTime.MinValue;
        private bool _cVisible, _cFirePhase;
        private float _cLastAlpha = -1f, _cLastScale = -1f, _cLastTy = -999f;
        private CoinSkinKind _cAppliedSkin, _coinResolvedSkin;
        private string _coinRawSkin, _coinRequestedSkinKey;
        private bool _cNeedsBind, _coinLogPop;

        // 4. Optional custom skin texture (loaded at most once per match + skin id)
        private string _coinSkinTexKey, _coinSkinTriedKey;
        private Texture2D _coinSkinTex;
        private readonly List<Texture2D> _coinTexOwned = new(2);
        private Task<(string Key, ArtworkImage Img, ArtworkPixels Pix, Exception Err)> _coinSkinTask;

        // Cost diagnostics
        private long _coinTicks, _coinTicksMax, _coinFrames, _coinUpdates, _coinShownFrames;
        private double _coinCreateMs = -1;

        private bool _coinAllowChip, _coinAllowCards, _coinAllowFlash;
        private bool CoinChipEnabled => !_coinReplay && _coinAllowChip && InFmCoinStore.ChipOn;
        private bool SevenFlashOnly => _sevenId != null && _coinAllowFlash && InFmCoinStore.FlashOn &&
                                     !(_coinAllowCards && InFmCoinStore.CardsOn);
        private bool CoinCardsEnabled => (_coinAllowCards && InFmCoinStore.CardsOn) || SevenFlashOnly;
        private bool CoinFlashEnabled => _sevenId == null && _coinAllowFlash && InFmCoinStore.FlashOn;
        private bool IsGoalCardBlockingCoin => IsInFmGoalShowing || IsInFmScorerShowing || (_ifOn && _ifGoalShown);

        private void TickInFmCoin()
        {
            var now = DateTime.UtcNow;
            if (!_coinOn)
            {
                if (_coinQuietSince != default || !ReferenceEquals(_coinMenuDoc, null)) StopCoinWarmProbe();
                if (_coinObject != null || _coinSteps != null || _coinTexOwned.Count > 0 || _coinActive.Count > 0 || _coinQueue.Count > 0 || _cActive != null || _cPending != null)
                    HideInFmCoin("off");
                return;
            }
            if (!CanRunInFmPiece("coin", now, ref _coinBroken, ref _coinErrMatch, ref _coinErrCount, ref _coinRetryAt)) return;

            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _coinFrames++;
                if (_effectClearCoins) { RevokeGoalCoins(); _effectClearCoins = false; }
                double dt = _coinLastTick == DateTime.MinValue ? 0.016 : (now - _coinLastTick).TotalSeconds;
                if (_coinQuietSince != default && (_coinLastTick == DateTime.MinValue || dt > 0.5 || dt < 0)) StopCoinWarmProbe();
                _coinLastTick = now;
                if (dt < 0.0) dt = 0.0; else if (dt > 0.25) dt = 0.25;

                var card = LiveMatch.CardNow;
                var ftDet = card == null ? LiveMatch.FullTimeNow : null;
                if (card == null && ftDet == null)
                {
                    if (_coinMatchKey != null || (!_coinWarmReady && _coinObject != null)) HideInFmCoin("no live match");
                    else QueueIdleCoin(now);
                    return;
                }

                if (_coinMatchKey == null)
                {
                    StopCoinWarmProbe();
                    _coinMenuDoc = null;
                    _coinWarmFailed = false;
                    if (_coinWarmReady)
                    {
                        if (!WarmCoinMatches()) DestroyCoinDocument("warm settings changed");
                        else
                        {
                            _coinWarmReady = false;
                            _coinWarmPanel = null;
                            Plugin.L.LogInfo("[coin-warm] live reuse (CreateDocument skipped).");
                        }
                    }
                }

                string home = card.HasValue ? card.Value.Home : (ftDet?.home ?? "");
                string away = card.HasValue ? card.Value.Away : (ftDet?.away ?? "");
                string period = card.HasValue ? card.Value.Period : "FT";
                string minStr = card.HasValue ? card.Value.Min : "FT";
                var detail = LiveMatch.MatchNow ?? ftDet;
                bool replay = detail == null ? _coinReplay : string.Equals(detail.replay, "True", StringComparison.OrdinalIgnoreCase);
                if (replay != _coinReplay)
                {
                    // A goal replay can interrupt B. Do not discard it or the waiting A cards.
                    _coinReplay = replay;
                    SetCoinHeaderWalletVisible(false);
                    _coinWalletReady = _coinRolling = false;
                    _coinPlusSum = 0;
                    _coinSeenWalletVer = _coinShownWallet = _coinTargetWallet = -1;
                    if (_coinDeltaLbl != null) SetIpDisplay(_coinDeltaLbl, false);
                    SetCoinChipGreenState(false);
                }
                if (_coinMatchKey == null || home != _coinHome || away != _coinAway)
                {
                    _coinHome = home;
                    _coinAway = away;
                    ResetCoinForNewMatch(home + "|" + away);
                }
                string mk = _coinMatchKey;

                bool wantThin = _uiThin && !_moveBroken;
                if (_coinObject != null && (_coinBuiltThin != wantThin ||
                    Mathf.Abs(_coinDraftScale - PpPanelScale()) > 0.001f || Mathf.Abs(_coinWarmScale - InFmTextK()) > 0.001f))
                    DestroyCoinDocument("layout or scale changed");

                // Always drain new events so nothing is missed, even during a momentary pause.
                DrainIncomingCoinEvents(now);
                if (_coinObject == null || _coinSteps != null)
                {
                    // A cold start or a settings change can miss the idle window. Keep draining
                    // events, but defer the host and remaining slices until the goal cards clear.
                    if (!IsGoalCardBlockingCoin) EnqueueBuild("coin", _coinBuildAction ??= BuildInFmCoin, true);
                    return;
                }

                bool isHt = card.HasValue && (IsHalfTimePeriod(period) || IsDressingRoomBreak(period, minStr));
                // Drain normally to preserve event identity and cancellation order.
                // Pause all three consumers, including wallet and queue-count badges.
                bool pausedAll = _open || _ifAside || isHt || InFmStatsHeld;
                if (pausedAll)
                {
                    SetCoinRootShown(false);
                    return;
                }
                SetCoinRootShown(true);

                string rawSkin = InFmCoinStore.FlashSkin ?? "";
                if (_coinRawSkin != rawSkin)
                {
                    _coinRawSkin = rawSkin;
                    _coinResolvedSkin = ResolveCoinFlashSkin(rawSkin, out string canonical);
                    _coinRequestedSkinKey = canonical == "base" ? null : mk + "|" + rawSkin;
                    _cNeedsBind = true;
                    RequestCoinSkinTexture(canonical, rawSkin);
                }
                if (_coinSkinTask != null && _coinSkinTask.IsCompleted && TryInFmWork(InFmWork.Coin))
                    PumpCoinSkinTexture();
                CoinSkinKind skin = _coinResolvedSkin;

                if (_cPending != null || _cActive != null || _coinActive.Count != 0 || _coinQueue.Count != 0)
                    FitCoinSafeArea();
                // 1. Update the optional A-header wallet. No standalone wallet is drawn.
                if (_sevenId == null || (_coinStackVisible && !_mvCoin.Folded && !_mvCoin.SevenShelved)) TickCoinChip(now);

                // 2. Centre pop (GOAL / scorer > B > A)
                TickCoinFlash(now, dt, skin);

                // 3. A card with waiting count or legacy compact summaries
                TickCoinCards(dt, mk, skin);

                if (_cVisible || _coinStackVisible) _coinShownFrames++;
            }
            catch (Exception e)
            {
                OnInFmPieceError("coin", e, now, ref _coinBroken, ref _coinErrMatch, ref _coinErrCount, ref _coinRetryAt);
                HideInFmCoin("error");
            }
            finally
            {
                try
                {
                    long spent = Stopwatch.GetTimestamp() - t0;
                    _coinTicks += spent; if (spent > _coinTicksMax) _coinTicksMax = spent;
                    LogInFmCoinMinute(now);
                }
                catch (Exception) { }
            }
        }

        private void ResetCoinForNewMatch(string mk)
        {
            _coinMatchKey = mk;
            SetCoinHeaderWalletVisible(false);
            SetCoinFlashVisible(false);
            SetCoinStackVisible(false);
            _coinMatchLogs = 0;
            _coinSeenWalletVer = -1;
            _coinShownWallet = _coinTargetWallet = -1;
            _coinWalletReady = false;
            if (_coinDeltaLbl != null) SetIpDisplay(_coinDeltaLbl, false);
            SetCoinChipGreenState(false);
            _coinActive.Clear();
            _coinQueue.Clear();
            _cPending = _cActive = null;
            _cElapsed = 0.0;
            _cLastStartedAt = DateTime.MinValue;
            _coinPlusUntil = _coinRollAt = DateTime.MinValue;
            _coinPlusSum = 0;
            _coinRolling = false;
            ClearCoinSkinTextures();
            for (int i = 0; i < CoinMaxActiveCards; i++) if (_coinViews[i] != null) _coinViews[i].BoundId = -1;
        }

        // No goal attribution by proximity alone. Legacy donation payloads
        // carry a minute and line/quote but no reliable goal id. Only pair a
        // clear celebration with a matching, recently seen score edge.
        private bool PairGoalCoin(CoinEv ev)
        {
            if (ev.Kind == CoinEvKind.Join) return true;
            if (!ev.GoalPin && ev.Kind is not (CoinEvKind.Don or CoinEvKind.BigDon)) return true;
            var owner = _goalEffects.Last;
            var receipt = new GoalEffects.Receipt(false, ev.Who, ev.Line, ev.Quote, ev.Minute, ev.Amount);
            if (_goalEffects.WasRevoked(receipt)) return false;
            if (!ev.GoalPin)
            {
                if (_effectMinute < 0 || ev.Minute < _effectMinute || ev.Minute > _effectMinute + 1 ||
                    ev.GoalReceived < _effectAt - 2000 || ev.GoalReceived > _effectAt + 12000 ||
                    !(GoalEffects.Celebration(ev.Line) || GoalEffects.Celebration(ev.Quote))) return true;
            }
            // Unversioned retries must not migrate to a replacement goal.
            if (ev.Replay || GoalReplay || !owner.HasGoal || _goalEffects.Repeated ||
                (ev.GoalNo > 0 && ev.GoalNo != owner.Ordinal) ||
                (ev.GoalHs >= 0 && ev.GoalHs != owner.Hs) ||
                (ev.GoalAs >= 0 && ev.GoalAs != owner.Away) ||
                (ev.GoalSide != null && ev.GoalSide != (owner.Home ? "h" : "a"))) return false;
            _goalEffects.Remember(receipt);
            ev.GoalOwner = owner;
            return true;
        }

        private void RevokeGoalCoins()
        {
            // Prune the bounded FIFO in place, retaining the order, timing and
            // wallet of unrelated donations, milestones and subscriptions.
            for (int left = _coinQueue.Count; left > 0; --left)
            {
                var ev = _coinQueue.Dequeue();
                if (!_goalEffects.Revoked(ev.GoalOwner)) _coinQueue.Enqueue(ev);
            }
            bool refresh = false;
            for (int i = _coinActive.Count - 1; i >= 0; --i)
                if (_goalEffects.Revoked(_coinActive[i].Ev.GoalOwner))
                {
                    _coinActive.RemoveAt(i);
                    refresh = true;
                }
            if (refresh) SetCoinStackVisible(false);
            if (_cPending != null && _goalEffects.Revoked(_cPending.GoalOwner)) _cPending = null;
            if (_cActive != null && _goalEffects.Revoked(_cActive.GoalOwner))
            {
                _cActive = null;
                _cElapsed = 0;
                _cNeedsBind = true;
                SetCoinFlashVisible(false);
            }
        }

        private void DrainIncomingCoinEvents(DateTime now)
        {
            _coinTakeBuf.Clear();
            InFmCoinStore.TryTake(ref _coinSeenEvId, _coinTakeBuf);
            // The two store buffers share one serial. Merge a bounded batch in wire order.
            for (int j = 0; j < 8; ++j)
            {
                if (!InFmCoinStore.TakeJoin(out var join)) break;
                if (join != null && (CoinCardsEnabled || CoinFlashEnabled)) MergeCoinJoin(join);
            }
            if (_coinTakeBuf.Count == 0) return;

            bool flashOn = CoinFlashEnabled;
            bool cardsOn = CoinCardsEnabled;
            for (int i = 0; i < _coinTakeBuf.Count; i++)
            {
                var ev = _coinTakeBuf[i];
                if (ev == null || !PairGoalCoin(ev)) continue;
                if (ev.Kind == CoinEvKind.Join) ev.Id = -ev.Id - 1; // preserve the join display namespace
                // Use the displayed amount, even if an older sender mislabeled a donation.
                // Combined small donations are one summary, never a large-donor flash.
                if (ev.Kind is CoinEvKind.Don or CoinEvKind.BigDon)
                    ev.Kind = ev.Amount >= InFmCoinStore.PopCoins && !IsCoinBatch(ev.Who) ? CoinEvKind.BigDon : CoinEvKind.Don;
                if (SevenFlashOnly && ev.Kind != CoinEvKind.BigAch && !IsCoinPop(ev)) continue;
                // Each eligible support event takes one FIFO position. Bursts never lose B
                // to the legacy achievement cooldown and never display A before B.
                if (ev.Kind == CoinEvKind.BigAch && flashOn)
                {
                    bool cooling = _cActive != null || _cPending != null
                        || (_cLastStartedAt != DateTime.MinValue && (now - _cLastStartedAt).TotalSeconds < CoinFlashCooldown);
                    if (!cooling)
                    {
                        _cPending = ev;
                        continue;
                    }
                }
                if (cardsOn || (flashOn && IsCoinPop(ev))) EnqueueCoinCard(ev);
            }
            _coinTakeBuf.Clear();
        }

        // Keep repeat throttling in the store. A busy front card must not strand a milestone.
        private void MergeCoinJoin(JoinEv j)
        {
            if (j.Kind == JoinEvKind.Subs ? j.Delta <= 0 : (string.IsNullOrWhiteSpace(j.Who) || j.Months <= 0))
            {
                if (_coinMatchLogs < CoinMaxLogsPerMatch)
                {
                    _coinMatchLogs++;
                    Plugin.L.LogInfo($"[coin] join skipped (empty) kind={j.Kind} m={j.Months} d={j.Delta}");
                }
                return;
            }
            var ev = new CoinEv { Id = j.Id, Kind = CoinEvKind.Join, Months = j.Months,
                Quote = j.Quote, Minute = j.Minute, Replay = j.Replay };
            if (j.Kind == JoinEvKind.Subs) { ev.Line = "+" + FormatCoins(j.Delta); ev.Next = "총 " + FormatCoins(j.Total) + "명"; }
            else
            {
                ev.Who = j.Who;
                ev.Line = j.Months + "개월 구독" + (j.Count > 1 ? " 외 " + (j.Count - 1) + "명" : "");
            }
            int index = _coinTakeBuf.Count;
            while (index > 0 && _coinTakeBuf[index - 1].Id > ev.Id) --index;
            _coinTakeBuf.Insert(index, ev);
        }

        private static bool IsCoinBatch(string who) => who != null && who.StartsWith("후원 ", StringComparison.Ordinal)
            && who.EndsWith("건", StringComparison.Ordinal) && who.Length > 4
            && int.TryParse(who.AsSpan(3, who.Length - 4), NumberStyles.None, CultureInfo.InvariantCulture, out int count) && count > 1;

        private void EnqueueCoinCard(CoinEv ev)
        {
            if (ev == null) return;
            // Small (<20 coin) rapid donations waiting in queue coalesce into '후원 N건 · M 코인' (ref-13 Section 1 right)
            if (ev.Kind == CoinEvKind.Don && ev.Amount > 0 && ev.Amount < 20 && string.IsNullOrWhiteSpace(ev.Line) && _coinActive.Count + _coinQueue.Count >= CoinMaxActiveCards && _coinQueue.Count > 0)
            {
                foreach (var q in _coinQueue)
                {
                    if (q.Kind == CoinEvKind.Don && q.GoalOwner == ev.GoalOwner && q.Replay == ev.Replay && q.Amount > 0 && (q.Amount < 20 || (q.Line != null && q.Line.StartsWith("후원 ", StringComparison.Ordinal))))
                    {
                        int prevCnt = 1;
                        if (q.Line != null && q.Line.StartsWith("후원 ", StringComparison.Ordinal))
                        {
                            int gIdx = q.Line.IndexOf("건", StringComparison.Ordinal);
                            if (gIdx > 3 && int.TryParse(q.Line.AsSpan(3, gIdx - 3), NumberStyles.Integer, CultureInfo.InvariantCulture, out int pc)) prevCnt = pc;
                        }
                        int nextCnt = prevCnt + 1;
                        q.Amount += ev.Amount;
                        q.Who = "후원 " + ScoreText(nextCnt) + "건";
                        q.Quote = null;
                        q.Minute = ev.Minute != 0 ? ev.Minute : q.Minute;
                        q.Line = q.Who + " · " + FormatCoins(q.Amount) + " 코인";
                        return;
                    }
                }
            }
            if (_coinQueue.Count >= CoinMaxQueue) _coinQueue.Dequeue();
            _coinQueue.Enqueue(ev);
        }

        private static float CoinReservedTop(float px, float scale) => Mathf.Max(CoinSafeTop * px, CoinSafeTop / scale);

        // Keep a physical floor on smaller displays. Clip even when a transform
        // nudges the scaled stack upward or an older preference contains y=0.
        private void FitCoinSafeArea()
        {
            int w = Screen.width, h = Screen.height;
            if (_coinLayoutW == w && _coinLayoutH == h && _coinLayoutText == InFmFmText) return;
            _coinLayoutW = w; _coinLayoutH = h; _coinLayoutText = InFmFmText;
            float px = CoinPx(1f);
            _coinTopLimit = CoinReservedTop(px, PpPanelScale());
            _coinSafe.style.top = new StyleLength(_coinTopLimit);
            _coinStage.style.top = new StyleLength(-_coinTopLimit);
            float start = Mathf.Max(CoinStartY * px, _coinTopLimit + 24f);
            _coinFlashHolder.style.top = new StyleLength(start);
            _coinStackHolder.style.top = new StyleLength(_mvCoin.HasCustomPos ? Mathf.Max(_coinTopLimit, _mvCoin.PosY) : start);
        }

        // ── 1. Coin Chip ───────────────────────────────────────────────────

        private void TickCoinChip(DateTime now)
        {
            if (_coinChip == null || !CoinChipEnabled)
            {
                _coinWalletReady = false;
                SetCoinHeaderWalletVisible(false);
                return;
            }

            long ver = InFmCoinStore.WalletVersion;
            if (ver != _coinSeenWalletVer)
            {
                int w = InFmCoinStore.Wallet;
                int dw = InFmCoinStore.WalletDelta;
                bool firstRead = _coinSeenWalletVer < 0 || _coinShownWallet < 0;
                _coinSeenWalletVer = ver;
                if (w < 0)
                {
                    _coinShownWallet = _coinTargetWallet = -1;
                    _coinPlusSum = 0; _coinRolling = false;
                    SetIpDisplay(_coinDeltaLbl, false);
                    SetCoinChipGreenState(false);
                    _coinWalletReady = false;
                    return;
                }
                if (_sevenId != null || firstRead || dw <= 0)
                {
                    _coinTargetWallet = w;
                    if (_coinPlusSum <= 0)
                    {
                        _coinShownWallet = w;
                        _coinRolling = false;
                        SetCoinLabel(_coinWalletLbl, ref _coinWalletCache, FormatCoins(w));
                    }
                }
                else
                {
                    if (_coinPlusSum <= 0)
                    {
                        _coinRollFrom = _coinShownWallet >= 0 ? _coinShownWallet : Math.Max(0, w - dw);
                        _coinShownWallet = _coinRollFrom;
                        SetCoinLabel(_coinWalletLbl, ref _coinWalletCache, FormatCoins(_coinShownWallet));
                        _coinPlusSum = dw;
                    }
                    else
                    {
                        _coinPlusSum += dw;
                    }
                    _coinTargetWallet = w;
                    _coinPlusUntil = now.AddSeconds(CoinChipPlusSec);
                    _coinRolling = false;
                    SetCoinChipGreenState(true);
                    SetCoinLabel(_coinDeltaLbl, ref _coinDeltaCache, "+" + FormatCoins(_coinPlusSum));
                    SetIpDisplay(_coinDeltaLbl, true);
                }
            }

            if (_coinTargetWallet < 0)
            {
                _coinWalletReady = false;
                SetCoinHeaderWalletVisible(false);
                return;
            }

            // Finish 3.0 s '+N' green state -> trigger 0.4 s roll to _coinTargetWallet
            if (_coinPlusSum > 0 && now >= _coinPlusUntil)
            {
                _coinPlusSum = 0;
                SetIpDisplay(_coinDeltaLbl, false);
                SetCoinChipGreenState(false);
                if (_coinShownWallet != _coinTargetWallet)
                {
                    _coinRollFrom = _coinShownWallet;
                    _coinRollAt = now;
                    _coinRolling = true;
                }
            }

            if (_coinRolling)
            {
                int beforeRoll = _coinShownWallet;
                double rAge = (now - _coinRollAt).TotalSeconds;
                if (rAge >= CoinChipRollSec)
                {
                    _coinRolling = false;
                    _coinShownWallet = _coinTargetWallet;
                }
                else
                {
                    float t = Mathf.Clamp01((float)(rAge / CoinChipRollSec));
                    float ease = 1f - (1f - t) * (1f - t);
                    _coinShownWallet = Mathf.RoundToInt(Mathf.Lerp(_coinRollFrom, _coinTargetWallet, ease));
                }
                // Round first. Do not format an identical number every frame of the roll.
                if (_coinShownWallet != beforeRoll)
                    SetCoinLabel(_coinWalletLbl, ref _coinWalletCache, FormatCoins(_coinShownWallet));
            }

            _coinWalletReady = true;
        }

        private void SetCoinHeaderWalletVisible(bool show)
        {
            if (_coinChip == null || _coinChipVisible == show) return;
            _coinChipVisible = show;
            _coinChip.style.display = new StyleEnum<DisplayStyle>(show ? DisplayStyle.Flex : DisplayStyle.None);
        }

        private void SetCoinChipGreenState(bool green)
        {
            if (_coinChip == null || _coinChipGreen == green) return;
            _coinChipGreen = green;
            float bw = green ? 1.6f : 1.25f;
            Color bc = green ? CoinGreenCol : CoinGoldCol;
            _coinChip.style.borderTopWidth = _coinChip.style.borderBottomWidth = _coinChip.style.borderLeftWidth = _coinChip.style.borderRightWidth = new StyleFloat(bw);
            _coinChip.style.borderTopColor = _coinChip.style.borderBottomColor = _coinChip.style.borderLeftColor = _coinChip.style.borderRightColor = new StyleColor(bc);
        }

        // B takes the head once. Completion hands the same event to A without requeueing it.

        private void TickCoinFlash(DateTime now, double dt, CoinSkinKind skin)
        {
            if (_coinFlashBox == null) return;
            if (!CoinFlashEnabled)
            {
                if (_cActive != null) { ReturnCoinToCards(_cActive); _cActive = null; }
                if (_cPending != null) { ReturnCoinToCards(_cPending); _cPending = null; }
                SetCoinFlashVisible(false);
                return;
            }

            // A GOAL or scorer pauses elapsed time, including when it interrupts a pop.
            if (IsGoalCardBlockingCoin)
            {
                // Resume the same animation without dispatching the donation twice.
                SetCoinFlashVisible(false);
                return;
            }

            if (_cActive == null && _cPending == null && _coinActive.Count == 0)
            {
                if (!CoinCardsEnabled)
                    while (_coinQueue.Count > 0 && !IsCoinPop(_coinQueue.Peek())) _coinQueue.Dequeue();
                if (_coinQueue.Count > 0 && IsCoinPop(_coinQueue.Peek())) _cPending = _coinQueue.Dequeue();
            }
            if (_cActive == null && _cPending != null)
            {
                _cActive = _cPending;
                _cPending = null;
                _cElapsed = 0.0;
                if (_cActive.Kind == CoinEvKind.BigAch) _cLastStartedAt = now;
                _cLastAlpha = _cLastScale = -1f;
                _cLastTy = -999f;
                _cNeedsBind = true;
                _coinLogPop = true;
            }

            if (_cActive == null)
            {
                SetCoinFlashVisible(false);
                return;
            }

            // A document can be recreated while a flash is in progress.
            if (_cNeedsBind || _coinPopSet != PieceId("coin"))
            {
                if (!TryInFmWork(InFmWork.Coin)) return;
                BindCoinFlashContent(_cActive, skin);
                if (_coinLogPop)
                {
                    _coinLogPop = false;
                    LogCoinShown(_cActive, IsCoinPop(_cActive) ? "b" : "c");
                }
                _cNeedsBind = false;
            }
            double duration = IsCoinPop(_cActive) ? CoinPopSeconds : CoinFlashTotal;
            if (_cVisible) _cElapsed += dt; // don't charge a hidden, interrupted or budget-deferred frame
            if (_cElapsed >= duration)
            {
                var finished = _cActive;
                _cActive = null;
                SetCoinFlashVisible(false);
                ReturnCoinToCards(finished);
                return;
            }

            SetCoinFlashVisible(true);

            // Entrance and exit are included in the visible duration for either skin.
            CoinSkinKind effSkin = _cAppliedSkin;
            float alpha = 1f, scale = 1f, ty = 0f;
            if (_cElapsed < CoinFlashIn)
            {
                float p = Mathf.Clamp01((float)(_cElapsed / CoinFlashIn));
                float ease = 1f - (1f - p) * (1f - p);
                alpha = ease;
                if (effSkin == CoinSkinKind.Ribbon)
                {
                    // '위에서 툭 떨어짐'
                    ty = Mathf.Lerp(-22f, 0f, ease) + (p > 0.72f ? Mathf.Sin((p - 0.72f) / 0.28f * Mathf.PI) * 2.5f : 0f);
                }
                else
                {
                    // '0.2초 커지며 등장'
                    scale = Mathf.Lerp(1f, 1.02f, ease);
                }
            }
            else if (_cElapsed > duration - CoinFlashOut)
            {
                float p = Mathf.Clamp01((float)((_cElapsed - (duration - CoinFlashOut)) / CoinFlashOut));
                alpha = 1f - p;
                scale = 1f; // fade only, preserve the 11.5 screen-pixel floor
            }

            // Fire skin: '테두리가 1초 일렁임'
            if (effSkin == CoinSkinKind.Fire)
            {
                bool phase = _cElapsed < 1.0 && (((int)(_cElapsed * 14.0) & 1) == 1);
                if (phase != _cFirePhase)
                {
                    _cFirePhase = phase;
                    Color fc = phase ? SkinFireEdgeB : SkinFireEdgeA;
                    _coinFlashBox.style.borderTopColor = _coinFlashBox.style.borderBottomColor = _coinFlashBox.style.borderLeftColor = _coinFlashBox.style.borderRightColor = new StyleColor(fc);
                }
            }

            float qa = alpha >= 0.99f ? 1f : Mathf.Round(alpha * 25f) / 25f;
            float qs = Mathf.Abs(scale - 1f) < 0.006f ? 1f : Mathf.Round(scale * 50f) / 50f;
            float qty = Mathf.Abs(ty) < 0.3f ? 0f : Mathf.Round(ty * 2f) / 2f;

            if (qa != _cLastAlpha) { _cLastAlpha = qa; _coinFlashBox.style.opacity = new StyleFloat(qa); }
            if (qs != _cLastScale)
            {
                _cLastScale = qs;
                try { _coinFlashBox.style.scale = new StyleScale(new Scale(new Vector3(qs, qs, 1f))); } catch (Exception) { }
            }
            if (qty != _cLastTy)
            {
                _cLastTy = qty;
                try { _coinFlashBox.style.translate = new StyleTranslate(new Translate(new Length(0f), new Length(qty), 0f)); } catch (Exception) { }
            }
        }

        // The supplied wardrobe has six per-piece keys. PieceLook inherits the full
        // worn palette for coin. Explicit alert cosmetics still own their trim.
        private (Color Ink, Color Dim, Color Amount, Color Track, Color Message, Color Bubble)
            PaintCoinSurface(VisualElement box, VisualElement layer, bool pop, bool sub, CoinSkinKind skin)
        {
            var look = PieceLook("coin");
            bool worn = !PieceStock("coin");
            bool plain = !worn && skin == CoinSkinKind.Base;
            Color bg = worn ? look.Bg : skin switch
            {
                CoinSkinKind.Fire => SkinFireBg,
                CoinSkinKind.Ribbon => SkinRibbonBg,
                CoinSkinKind.Board => SkinBoardBg,
                _ => pop ? Pc(21, 23, 27, .96f) : Pc(20, 23, 27, .95f)
            };
            bool light = worn ? look.Light : skin == CoinSkinKind.Ribbon;
            Color ink = worn ? look.Text : light ? SkinRibbonInk : Color.white;
            Color dim = worn ? look.Dim : light ? SkinRibbonInk : pop ? Pc(232, 220, 196) : Pc(207, 196, 174);
            Color amount = worn ? (sub && look.Modern ? look.Assist : look.Accent) : skin switch
            {
                CoinSkinKind.Fire => SkinFireEdgeB,
                CoinSkinKind.Ribbon => SkinRibbonInk,
                CoinSkinKind.Board => SkinBoardEdge,
                _ => sub ? Pc(255, 135, 150) : Pc(255, 210, 87)
            };
            if (!plain) amount = EnsureContrast(amount, bg, 4.5f, light);
            Color track = skin != CoinSkinKind.Base ? SkinBorderColor(skin) : worn ? amount
                : sub ? Pc(229, 72, 93) : Pc(224, 168, 34);
            Color edge = pop && skin == CoinSkinKind.Base ? amount : track;
            edge.a = plain ? (pop ? .40f : .333f) : .78f;
            box.style.backgroundColor = new StyleColor(bg);
            box.style.borderTopWidth = box.style.borderBottomWidth = box.style.borderLeftWidth =
                box.style.borderRightWidth = new StyleFloat(CoinPx(pop ? 1.5f : 1f));
            box.style.borderTopColor = box.style.borderBottomColor = box.style.borderLeftColor =
                box.style.borderRightColor = new StyleColor(edge);
            var fill = pop ? (sub ? CoinPaint.GlowPink : CoinPaint.GlowGold)
                : (sub ? CoinPaint.CardPink : CoinPaint.CardGold);
            var texture = _coinPaint[(int)fill];
            if (texture != null) SetPicture(layer, texture);
            SetIpDisplay(layer, texture != null);
            layer.style.opacity = new StyleFloat(plain ? 1f : light ? .08f : .32f);
            return (ink, dim, amount, track, plain && !pop ? Pc(242, 237, 227) : ink,
                light ? Pc(0, 0, 0, .07f) : Pc(255, 255, 255, .063f));
        }

        private static string CoinSupportMessage(CoinEv ev)
        {
            string quote = CleanCoinText(ev.Quote, 72).Trim('\u0022', '\u201c', '\u201d');
            return quote.Length > 0 ? "\"" + quote + "\"" : "";
        }

        private void BindCoinFlashContent(CoinEv ev, CoinSkinKind skin)
        {
            using var timer = TimeHitch("coin", nameof(BindCoinFlashContent));
            bool ach = ev.Kind == CoinEvKind.BigAch;
            bool sub = ev.Kind == CoinEvKind.Join;
            _coinPopSet = PieceId("coin");
            _cAppliedSkin = ach ? CoinSkinKind.Base : skin;
            _cFirePhase = false;
            bool hasCustomBg = !ach && _coinSkinTex != null && _coinSkinTexKey == _coinRequestedSkinKey;
            if (hasCustomBg) SetPicture(_coinFlashSkinImg, _coinSkinTex);
            SetIpDisplay(_coinFlashSkinImg, hasCustomBg);
            SetIpDisplay(_coinFlashMedalIcon, ach);
            SetIpDisplay(_coinFlashLedDots, !ach && skin == CoinSkinKind.Board);
            SetIpDisplay(_coinPopBadge.Box, !ach);
            SetIpDisplay(_coinPopTier, !ach);
            SetIpDisplay(_coinFlashPreLbl, !ach);
            SetIpDisplay(_coinFlashUnitLbl, !ach);
            SetIpDisplay(_coinPopReplay, ev.Replay);
            string who = CleanCoinText(ev.Who, 24);
            _coinFlashBox.style.width = new StyleLength(CoinPx(ach ? 376f : 470f));
            Pad(_coinFlashBox, CoinPx(16f), CoinPx(ach ? 5f : 14f));
            Round(_coinFlashBox, CoinPx(ach ? 4f : 18f));
            _coinFlashHiLbl.style.fontSize = new StyleLength(CoinFs(ach ? 15f : 38f));
            if (ach)
            {
                SetIpDisplay(_coinPopGlow, false);
                SetIpDisplay(_coinPopMessage, false);
                _coinFlashBox.style.backgroundColor = new StyleColor(Pc(24, 18, 36, .97f));
                _coinFlashBox.style.borderTopWidth = _coinFlashBox.style.borderBottomWidth = _coinFlashBox.style.borderLeftWidth =
                    _coinFlashBox.style.borderRightWidth = new StyleFloat(CoinPx(1f));
                _coinFlashBox.style.borderTopColor = _coinFlashBox.style.borderBottomColor = _coinFlashBox.style.borderLeftColor =
                    _coinFlashBox.style.borderRightColor = new StyleColor(CoinPurpleCol);
                _coinFlashHiLbl.style.color = new StyleColor(CoinPurpleCol);
                _coinPopReplay.style.color = new StyleColor(CoinDimCol);
                string title = who.Length > 0 ? who : CleanCoinText(ev.Line, 28);
                SetCoinLabel(_coinFlashHiLbl, ref _coinFlashHiCache, "업적 · " + (title.Length > 0 ? title : "달성!"));
                return;
            }

            var c = PaintCoinSurface(_coinFlashBox, _coinPopGlow, true, sub, skin);
            BindCoinBadge(_coinPopBadge, sub ? ev.Months : 0, true);
            _coinPopTier.text = sub ? "장기 구독" : "대박 후원";
            _coinPopTier.style.backgroundColor = new StyleColor(c.Amount);
            _coinPopTier.style.color = new StyleColor(RelLum(c.Amount) > .20f ? CoinDarkInk : Color.white);
            _coinFlashPreLbl.style.color = new StyleColor(c.Ink);
            _coinFlashHiLbl.style.color = _coinFlashUnitLbl.style.color = new StyleColor(c.Amount);
            _coinPopMessage.style.color = new StyleColor(c.Message);
            _coinPopReplay.style.color = new StyleColor(c.Dim);
            SetCoinLabel(_coinFlashPreLbl, ref _coinFlashPreCache,
                who.Length > 0 ? who + " 님" : sub ? "구독" : "후원");
            SetCoinLabel(_coinFlashHiLbl, ref _coinFlashHiCache,
                sub ? ScoreText(ev.Months) : FormatCoins(Math.Max(0, ev.Amount)));
            SetCoinLabel(_coinFlashUnitLbl, ref _coinPopUnitCache, sub ? "개월 구독" : "코인");
            string message = CoinSupportMessage(ev);
            SetCoinLabel(_coinPopMessage, ref _coinPopMessageCache, message);
            SetIpDisplay(_coinPopMessage, message.Length > 0);
        }

        private void SetCoinFlashVisible(bool show)
        {
            if (_coinFlashHolder == null || _cVisible == show) return;
            _cVisible = show;
            _coinFlashHolder.style.display = new StyleEnum<DisplayStyle>(show ? DisplayStyle.Flex : DisplayStyle.None);
        }

        private void ReturnCoinToCards(CoinEv ev)
        {
            if (!CoinCardsEnabled) return;
            // Only a legacy achievement can interrupt a stack. Preserve the partially
            // read card and put its last preview back at the head of the bounded queue.
            if (_coinActive.Count >= CoinMaxActiveCards)
            {
                int last = _coinActive.Count - 1;
                if (_coinQueue.Count == CoinMaxQueue) _coinQueue.Dequeue();
                int queued = _coinQueue.Count;
                _coinQueue.Enqueue(_coinActive[last].Ev);
                while (queued-- > 0) _coinQueue.Enqueue(_coinQueue.Dequeue());
                _coinActive.RemoveAt(last);
            }
            _coinActive.Insert(0, CoinCardEntryFor(ev));
        }

        // ── 3. A cards (hover pause, drag/–/×) ─

        private void TickCoinCards(double dt, string mk, CoinSkinKind skin)
        {
            if (_coinStackHolder == null) return;
            if (!CoinCardsEnabled)
            {
                _coinActive.Clear();
                if (!CoinFlashEnabled) _coinQueue.Clear();
                SetCoinStackVisible(false);
                return;
            }

            // A never runs down off screen. The centre pop yields to GOAL and the scorer,
            // then hands its matching A to the stack ahead of later arrivals.
            if (IsGoalCardBlockingCoin || _cActive != null || _cPending != null)
            {
                SetCoinStackVisible(false);
                return;
            }

            bool mvOn = (_moveOn || _uiThin) && !_moveBroken;
            if (mvOn && _coinStackVisible)
                _mvCoin.Tick(this, mk, true, _coinCloseFirst ??= () => DismissCoinCardAt(0));
            if (_sevenId != null && _coinStackVisible && _mvCoin.SevenShelved && _coinActive.Count != 0) return;

            // Defend old saved positions too when applied before the shared mover update.
            if (_mvCoin.HasCustomPos && _mvCoin.PosY < _coinTopLimit && _coinStackHolder.style.top.value.value < _coinTopLimit)
                _coinStackHolder.style.top = new StyleLength(_coinTopLimit);
            bool folded = mvOn && _mvCoin.Folded;
            if (_coinStackVisible && !folded) UpdateCoinCardHoverFlags();
            if (_coinActive.Count > 0 && _coinStackVisible) AdvanceCoinCard(dt, folded);

            while (_coinActive.Count < CoinMaxActiveCards && _coinQueue.Count > 0)
            {
                var next = _coinQueue.Peek();
                // Never leak the milestone as a compact preview. A pending B starts
                // on the next flash turn once the last older A has left the screen.
                if (IsCoinPop(next) && CoinFlashEnabled) break;
                if (_coinActive.Count != 0 && (IsCoinSupport(next) || IsCoinSupport(_coinActive[0].Ev))) break;
                _coinActive.Add(CoinCardEntryFor(_coinQueue.Dequeue()));
            }

            int count = _coinActive.Count;
            if (count == 0)
            {
                SetCoinStackVisible(false);
                return;
            }
            if (!(mvOn && _mvCoin.HasCustomPos))
            {
                float wantRight = RightBesidePp(_coinStackGap, _coinCardWidth + 16f);
                if (Mathf.Abs(wantRight - _coinStackRight) > 0.5f)
                {
                    _coinStackRight = wantRight;
                    _coinStackHolder.style.right = new StyleLength(wantRight);
                }
            }

            int total = _coinActive.Count + _coinQueue.Count;
            if (_sevenId != null && folded)
            {
                // The visible header owns count and expiry; the hidden body gets no binds.
                SetCoinStackVisible(true);
                UpdateCoinFoldCount(total);
                return;
            }
            if (IsCoinSupport(_coinActive[0].Ev)) count = 1;
            else
                for (int i = 1; i < count; ++i)
                    if (IsCoinSupport(_coinActive[i].Ev)) { count = i; break; }
            if (_sevenId != null && _coinViews[0].BoundId != _coinActive[0].Ev.Id) DirtySeven();
            bool replaceFront = _coinViews[0].BoundId != _coinActive[0].Ev.Id;
            if ((replaceFront || _coinViews[0].BoundSet != PieceId("coin") || _coinViews[0].BoundSkin != skin)
                && !TryInFmWork(InFmWork.Coin))
            {
                if (replaceFront) SetCoinStackVisible(false);
                return;
            }
            SetCoinStackVisible(true);
            UpdateCoinFoldCount(total);

            for (int s = 0; s < CoinMaxActiveCards; s++)
            {
                var v = _coinViews[s];
                if (v == null) continue;
                if (s >= count)
                {
                    if (v.Visible) { v.Visible = v.Hovered = false; v.BoundId = -1; SetIpDisplay(v.Card, false); }
                    continue;
                }
                if (!v.Visible) { v.Visible = true; SetIpDisplay(v.Card, true); }
                var entry = _coinActive[s];
                if (s == 0 && v.BoundId != entry.Ev.Id) LogCoinShown(entry.Ev, "a");
                BindCoinCardSlot(v, entry, skin, s, s == count - 1 ? total - count : 0);
            }
        }

        private void UpdateCoinFoldCount(int total)
        {
            if (_coinFoldLbl == null || _coinFoldCount == total) return;
            _coinFoldCount = total;
            _coinFoldLbl.text = "코인 알림 (" + ScoreText(total) + ")";
        }

        private void AdvanceCoinCard(double dt, bool folded)
        {
            var current = _coinActive[0];
            var first = _coinViews[0];
            if (first.BoundId != current.Ev.Id && (_sevenId == null || !folded)) return;
            current.ShownSec += dt;
            if (folded || !first.Hovered) current.RemainingSec -= dt;
            if (current.RemainingSec <= 0.0) _coinActive.RemoveAt(0);
            else _coinActive[0] = current;
        }

        private static CoinCardEntry CoinCardEntryFor(CoinEv ev)
        {
            double hold = ev.Kind == CoinEvKind.Miss ? CoinHoldMiss : CoinHoldNormal;
            return new CoinCardEntry { Ev = ev, TotalSec = hold, RemainingSec = hold };
        }

        private void DismissCoinCardAt(int index)
        {
            if (index < 0 || index >= _coinActive.Count || index >= CoinMaxActiveCards) return;
            _coinActive.RemoveAt(index);
            _coinViews[index].Hovered = false;
        }

        private void UpdateCoinCardHoverFlags()
        {
            int t = Environment.TickCount;
            if ((uint)(t - _coinHoverTickAt) < 80u) return;
            _coinHoverTickAt = t;

            bool have = false;
            float cx = 0f, cy = 0f;
            try
            {
                if (GameHasFocus() && GetCursorPos(out var pt))
                {
                    var o = new TbPoint();
                    if (ClientToScreen(GetForegroundWindow(), ref o))
                    {
                        float k = PpPanelScale();
                        cx = (pt.X - o.X) / k;
                        cy = (pt.Y - o.Y) / k;
                        have = true;
                    }
                }
            }
            catch (Exception) { have = false; }

            for (int i = 0; i < CoinMaxActiveCards; i++)
            {
                var v = _coinViews[i];
                if (v == null || !v.Visible || v.Card == null) { if (v != null) v.Hovered = false; continue; }
                bool hov = false;
                if (have)
                {
                    try
                    {
                        var r = v.Card.worldBound;
                        hov = r.width > 4f && cx >= r.xMin && cx <= r.xMax && cy >= r.yMin && cy <= r.yMax;
                    }
                    catch (Exception) { hov = false; }
                }
                v.Hovered = hov;
            }
        }

        private void BindCoinCardSlot(CoinCardView v, CoinCardEntry entry, CoinSkinKind skin, int slot, int waiting)
        {
            var ev = entry.Ev;
            bool compact = slot > 0;
            bool support = !compact && IsCoinSupport(ev);
            bool rebind = v.BoundId != ev.Id || v.BoundKind != ev.Kind || v.BoundSkin != skin
                || v.BoundSet != PieceId("coin") || (ev.Kind == CoinEvKind.Don && ev.Line != v.BoundLine);
            if (v.BoundWaiting != waiting || rebind)
            {
                v.BoundWaiting = waiting;
                if (!compact)
                {
                    SetIpDisplay(v.Waiting, support && waiting > 0);
                    if (support && waiting > 0)
                        SetCoinLabel(v.Waiting, ref v.WaitingCache, "다음 " + ScoreText(waiting) + "개 대기 ▸");
                }
                if (!support)
                    SetCoinLabel(v.MetaLbl, ref v.MetaCache, compact ? "대기 " + ScoreText(slot)
                        + (waiting > 0 ? " +" + ScoreText(waiting) : "") : "정보창");
            }
            bool hideMeta = (compact || _coinBuiltThin) && (!_uiHover || v.Hovered
                || (!compact && (_coinViews[1].Hovered || _coinViews[2].Hovered)));
            if (!compact)
            {
                bool wallet = !ev.Replay && _coinWalletReady && !hideMeta;
                SetCoinHeaderWalletVisible(wallet);
                hideMeta |= wallet || support;
            }
            if (v.MetaHidden != hideMeta)
            {
                v.MetaHidden = hideMeta;
                SetIpDisplay(v.MetaLbl, !hideMeta);
            }

            if (rebind)
            {
                using var timer = TimeHitch("coin", nameof(BindCoinCardSlot));
                v.BoundLine = ev.Line;
                v.BoundId = ev.Id;
                v.BoundKind = ev.Kind;
                v.BoundSkin = skin;
                v.BoundSet = PieceId("coin");
                if (!compact) SetIpDisplay(v.Replay, ev.Replay);
                if (support) BindCoinSupport(v, ev, skin);
                else BindCoinSummary(v, ev, compact);
            }
            if (compact) return;

            // Slide in from the right (0.16s), fade out (0.18s), bottom timer bar (3px).
            float pct = entry.TotalSec > 0.01 ? Mathf.Clamp01((float)(entry.RemainingSec / entry.TotalSec)) : 0f;
            float qPct = Mathf.Round(pct * 100f);
            if (qPct != v.LastTimerPct)
            {
                v.LastTimerPct = qPct;
                v.TimerFill.style.width = new StyleLength(new Length(qPct, LengthUnit.Percent));
            }

            float alpha = entry.ShownSec < 0.16 ? Mathf.Clamp01((float)(entry.ShownSec / 0.16))
                : entry.RemainingSec < 0.18 ? Mathf.Clamp01((float)(entry.RemainingSec / 0.18)) : 1f;
            float slideX = entry.ShownSec < 0.16 ? Mathf.Lerp(18f, 0f, Mathf.Clamp01((float)(entry.ShownSec / 0.16)))
                : entry.RemainingSec < 0.18 ? 18f * (1f - alpha) : 0f;
            float qa = alpha >= 0.99f ? 1f : Mathf.Round(alpha * 20f) / 20f;
            float qx = slideX <= 0.3f ? 0f : Mathf.Round(slideX);
            if (qa != v.LastAlpha) { v.LastAlpha = qa; v.Card.style.opacity = new StyleFloat(qa); }
            if (qx != v.LastSlide)
            {
                v.LastSlide = qx;
                try { v.Card.style.translate = new StyleTranslate(new Translate(new Length(qx), new Length(0f), 0f)); } catch (Exception) { }
            }
        }

        private void BindCoinSummary(CoinCardView v, CoinEv ev, bool compact)
        {
            Color pillBg, pillFg, timerCol, cardBorder = CoinBorderCol;
            float borderW = CoinPx(1f);
            string kindText;

            switch (ev.Kind)
            {
                case CoinEvKind.Hit:
                    kindText = "예측 적중";
                    pillBg = CoinGreenCol;
                    pillFg = new Color(10f / 255f, 28f / 255f, 16f / 255f, 1f);
                    timerCol = CoinGreenCol;
                    break;
                case CoinEvKind.YBet:
                    kindText = "YagoBet";
                    pillBg = CoinGreenCol;
                    pillFg = new Color(10f / 255f, 28f / 255f, 16f / 255f, 1f);
                    timerCol = CoinGreenCol;
                    break;
                case CoinEvKind.Join:
                    kindText = "구독";
                    pillBg = CoinJoinCol;
                    pillFg = Color.white;
                    timerCol = CoinJoinCol;
                    break;
                case CoinEvKind.Miss:
                    kindText = "빗나감";
                    pillBg = CoinGreyCol;
                    pillFg = CoinTextCol;
                    timerCol = CoinGreyCol;
                    break;
                case CoinEvKind.BigAch:
                    kindText = "업적";
                    pillBg = CoinPurpleCol;
                    pillFg = new Color(20f / 255f, 14f / 255f, 34f / 255f, 1f);
                    timerCol = CoinPurpleCol;
                    cardBorder = new Color(CoinPurpleCol.r, CoinPurpleCol.g, CoinPurpleCol.b, 0.60f);
                    break;
                default: // CoinEvKind.Ach
                    kindText = "업적";
                    pillBg = CoinPurpleCol;
                    pillFg = new Color(20f / 255f, 14f / 255f, 34f / 255f, 1f);
                    timerCol = CoinPurpleCol;
                    break;
            }

            if (!compact) ResetCoinFront(v);
            v.Card.style.borderTopWidth = v.Card.style.borderRightWidth = v.Card.style.borderBottomWidth = new StyleFloat(borderW);
            v.Card.style.borderTopColor = v.Card.style.borderRightColor = v.Card.style.borderBottomColor = new StyleColor(cardBorder);
            v.Card.style.borderLeftColor = new StyleColor(timerCol);
            v.KindPill.style.backgroundColor = new StyleColor(pillBg);
            v.KindLbl.style.color = new StyleColor(pillFg);
            SetCoinLabel(v.KindLbl, ref v.KindCache, kindText);
            if (!compact) v.TimerFill.style.backgroundColor = new StyleColor(timerCol);

            string minTxt = ev.Minute < 0 && ev.Kind != CoinEvKind.Join ? "FT" : ev.Minute > 0 ? (ScoreText(ev.Minute) + "'") : "";
            SetCoinLabel(v.MinLbl, ref v.MinCache, minTxt);
            SetIpDisplay(v.MinLbl, minTxt.Length > 0);

            FormatCoinCardBody(ev, out string pre1, out string hi1, out string post1, out Color l1Col, out Color hi1Col, out string line2, out Color l2Col);
            v.Pre1Lbl.style.color = v.Post1Lbl.style.color = new StyleColor(l1Col);
            v.Hi1Lbl.style.color = new StyleColor(hi1Col);
            if (!compact) v.Line2Lbl.style.color = new StyleColor(l2Col);

            SetCoinLabel(v.Pre1Lbl, ref v.Pre1Cache, pre1);
            SetCoinLabel(v.Hi1Lbl, ref v.Hi1Cache, hi1);
            SetCoinLabel(v.Post1Lbl, ref v.Post1Cache, post1);
            SetCoinLabel(v.Line2Lbl, ref v.Line2Cache, line2);

            SetIpDisplay(v.Pre1Lbl, pre1.Length > 0);
            SetIpDisplay(v.Hi1Lbl, hi1.Length > 0);
            SetIpDisplay(v.Post1Lbl, post1.Length > 0);
            if (!compact) SetIpDisplay(v.Line2Lbl, line2.Length > 0);
        }

        private void BindCoinSupport(CoinCardView v, CoinEv ev, CoinSkinKind skin)
        {
            bool sub = ev.Kind == CoinEvKind.Join;
            float px = CoinPx(1f);
            var c = PaintCoinSurface(v.Card, v.Gradient, false, sub, skin);
            SetIpDisplay(v.Badge.Box, true);
            BindCoinBadge(v.Badge, sub ? ev.Months : 0, false);
            v.KindPill.style.backgroundColor = new StyleColor(Color.clear);
            Pad(v.KindPill, 0f, 0f);
            v.KindLbl.style.fontSize = new StyleLength(CoinFs(15f));
            v.KindLbl.style.color = new StyleColor(c.Ink);
            v.MinLbl.style.color = v.Replay.style.color = new StyleColor(c.Dim);
            v.Hi1Lbl.style.color = v.Post1Lbl.style.color = new StyleColor(c.Amount);
            v.Hi1Lbl.style.fontSize = new StyleLength(CoinFs(26f));
            v.Post1Lbl.style.fontSize = new StyleLength(CoinFs(14f));
            v.Post1Lbl.style.marginTop = new StyleLength(8f * px);
            v.Post1Lbl.style.marginLeft = new StyleLength(3f * px);
            v.Line2Lbl.style.backgroundColor = new StyleColor(c.Bubble);
            v.Line2Lbl.style.color = new StyleColor(c.Message);
            v.TimerFill.style.backgroundColor = new StyleColor(c.Track);

            string who = CleanCoinText(ev.Who, 24);
            string line = CleanCoinText(ev.Line, 72);
            bool batch = IsCoinBatch(who);
            if (!sub && who.Length == 0 && line.StartsWith("후원 ", StringComparison.Ordinal))
            {
                int split = line.IndexOf("건 · ", StringComparison.Ordinal);
                if (split > 0) { who = line.Substring(0, split + 1); batch = true; }
            }
            string minute = ev.Minute < 0 && !sub ? "FT" : ev.Minute > 0 ? ScoreText(ev.Minute) + "′" : "";
            string suffix = !batch && who.Length > 0 ? "님" : "";
            if (minute.Length > 0) suffix += (suffix.Length > 0 ? " · " : "") + minute;
            string amount = sub ? ScoreText(ev.Months) + "개월 구독" : FormatCoins(Math.Max(0, ev.Amount));
            int extra = sub ? line.IndexOf(" 외 ", StringComparison.Ordinal) : -1;
            string tail = !sub ? "코인 후원" : extra >= 0 ? line.Substring(extra + 1) : "";
            string message = CoinSupportMessage(ev);

            SetCoinLabel(v.KindLbl, ref v.KindCache, who.Length > 0 ? who : sub ? "구독" : "후원");
            SetCoinLabel(v.MinLbl, ref v.MinCache, suffix);
            SetCoinLabel(v.Hi1Lbl, ref v.Hi1Cache, amount);
            SetCoinLabel(v.Post1Lbl, ref v.Post1Cache, tail);
            SetCoinLabel(v.Line2Lbl, ref v.Line2Cache, message);
            SetIpDisplay(v.MinLbl, suffix.Length > 0);
            SetIpDisplay(v.Pre1Lbl, false);
            SetIpDisplay(v.Hi1Lbl, true);
            SetIpDisplay(v.Post1Lbl, tail.Length > 0);
            SetIpDisplay(v.Line2Lbl, message.Length > 0);
        }

        private static void ResetCoinFront(CoinCardView v)
        {
            // A support slot can be reused by a prediction, subscriber total or achievement.
            SetIpDisplay(v.Badge.Box, false);
            SetIpDisplay(v.Gradient, false);
            v.Card.style.backgroundColor = new StyleColor(CoinBgCol);
            v.Card.style.borderLeftWidth = new StyleFloat(CoinPx(4f));
            v.MinLbl.style.color = v.Replay.style.color = new StyleColor(CoinDimCol);
            Pad(v.KindPill, CoinPx(5f), 0f);
            v.KindLbl.style.fontSize = new StyleLength(CoinFs(11.5f));
            v.Hi1Lbl.style.fontSize = v.Post1Lbl.style.fontSize = new StyleLength(CoinFs(13f));
            v.Post1Lbl.style.marginTop = v.Post1Lbl.style.marginLeft = new StyleLength(0f);
            v.Line2Lbl.style.backgroundColor = new StyleColor(Color.clear);
        }

        private static void FormatCoinCardBody(CoinEv ev,
            out string pre1, out string hi1, out string post1,
            out Color l1Col, out Color hi1Col,
            out string line2, out Color l2Col)
        {
            pre1 = hi1 = post1 = line2 = "";
            l1Col = CoinTextCol;
            hi1Col = CoinGoldCol;
            l2Col = CoinDimCol;

            string who = CleanCoinText(ev.Who, 24);
            string line = CleanCoinText(ev.Line, 72);
            string quote = CleanCoinText(ev.Quote, 72);
            string next = CleanCoinText(ev.Next, 56);
            string amtStr = FormatCoins(Math.Max(0, ev.Amount));

            switch (ev.Kind)
            {
                case CoinEvKind.Hit:
                    hi1Col = CoinGreenTxtCol;
                    if (line.IndexOf("코인", StringComparison.Ordinal) >= 0 && !line.EndsWith("걸고", StringComparison.Ordinal))
                    {
                        pre1 = line;
                    }
                    else
                    {
                        pre1 = line.Length > 0 ? (line + " ") : "예측 적중 ";
                        hi1 = "+" + amtStr + " 코인";
                    }
                    if (quote.Length > 0) line2 = quote;
                    break;

                case CoinEvKind.Join:   // join-wire-v1 (GPT 62): '닉 님 · 12개월 구독' / '구독자 +1,200 · 총 8,400명'
                    hi1Col = CoinTextCol;
                    if (who.Length > 0) { pre1 = who + " 님 "; hi1 = line; }
                    else { pre1 = "구독자 "; hi1 = line; if (next.Length > 0) post1 = " · " + next; }
                    break;

                case CoinEvKind.Miss:
                    l1Col = CoinDimCol;
                    if (line.IndexOf("돌아오지", StringComparison.Ordinal) >= 0)
                    {
                        pre1 = line;
                    }
                    else
                    {
                        pre1 = (line.Length > 0 ? line : "예측")
                            + (ev.Amount > 0 ? (" · 건 " + amtStr + " 코인 돌아오지 않음") : " · 돌아오지 않음");
                    }
                    break;

                case CoinEvKind.YBet:
                    hi1Col = CoinGreenTxtCol;
                    if (ev.Of > 0)
                    {
                        pre1 = ScoreText(ev.Of) + "건 중 ";
                        hi1 = ScoreText(ev.Hits) + " 적중";
                        post1 = line.Length > 0 ? (" · " + line) : "";
                    }
                    else
                    {
                        pre1 = line.Length > 0 ? line : "YagoBet 경기 정산";
                    }
                    if (ev.Amount > 0)
                    {
                        line2 = "합계 +" + amtStr + " 코인";
                        l2Col = CoinGreenTxtCol;
                    }
                    else if (quote.Length > 0) line2 = quote;
                    break;

                case CoinEvKind.Ach:
                case CoinEvKind.BigAch:
                    hi1Col = CoinPurpleCol;
                    string baseAch = line.Length > 0 ? line : (who.Length > 0 ? (who + (ev.Kind == CoinEvKind.BigAch ? " 달성" : "")) : "업적 달성");
                    if (ev.Amount > 0 && baseAch.IndexOf("코인", StringComparison.Ordinal) < 0)
                    {
                        pre1 = baseAch + " · ";
                        hi1 = "+" + amtStr + " 코인";
                    }
                    else
                    {
                        pre1 = baseAch;
                    }
                    if (next.Length > 0)
                        line2 = next.StartsWith("다음", StringComparison.Ordinal) ? next : ("다음: " + next);
                    else if (quote.Length > 0)
                        line2 = quote;
                    break;
            }
        }

        private void SetCoinStackVisible(bool show)
        {
            if (_coinStackHolder == null || _coinStackVisible == show) return;
            _coinStackVisible = show;
            if (!show)
            {
                _mvCoin.ClearHot();
                for (int i = 0; i < _coinViews.Length; i++)
                    if (_coinViews[i] != null) _coinViews[i].Hovered = false;
            }
            _coinStackHolder.style.display = new StyleEnum<DisplayStyle>(show ? DisplayStyle.Flex : DisplayStyle.None);
        }

        // ── 4. Shop Skin Lookup & Optional 1x-per-Match Artwork Cache ──────

        private static CoinSkinKind ResolveCoinFlashSkin(string rawId, out string canonical)
        {
            canonical = "base";
            if (string.IsNullOrWhiteSpace(rawId)) return CoinSkinKind.Base;
            string s = rawId.Trim().ToLowerInvariant();
            if (s.StartsWith("ysk-", StringComparison.Ordinal)) s = s.Substring(4);
            int dot = s.LastIndexOf('.');
            if (dot >= 0 && dot < s.Length - 1) s = s.Substring(dot + 1);
            foreach (string pre in new[] { "flash-", "don-", "coin-", "alert-", "goal-", "sbst-", "ovtop-", "ovgoal-" })
                if (s.StartsWith(pre, StringComparison.Ordinal) && s.Length > pre.Length) { s = s.Substring(pre.Length); break; }

            switch (s)
            {
                case "fire": case "flame": case "fireworks": case "fwork": case "smoke":
                case "flares": case "lava": case "heat": case "meteor": case "bolt":
                case "dragon": case "phoenix":
                    canonical = "fire"; return CoinSkinKind.Fire;

                case "ribbon": case "gold": case "super": case "goldrain": case "trophy":
                case "champ": case "vip": case "royal": case "hall": case "ticket":
                case "pennant": case "scarf": case "scarf2": case "laurel": case "paper": case "confetti":
                    canonical = "ribbon"; return CoinSkinKind.Ribbon;

                case "board": case "led": case "dot": case "stadium": case "pixel":
                case "retro": case "arcade": case "flip": case "flip2": case "lcd":
                case "crt": case "neon": case "glitch":
                    canonical = "board"; return CoinSkinKind.Board;

                default:
                    canonical = "base"; return CoinSkinKind.Base;
            }
        }

        private static Color SkinBorderColor(CoinSkinKind skin) => skin switch
        {
            CoinSkinKind.Fire => SkinFireEdgeA,
            CoinSkinKind.Ribbon => SkinRibbonCardEdge,
            CoinSkinKind.Board => SkinBoardEdge,
            _ => CoinGoldCol,
        };

        // Only the file read and Core pixel decode run on a worker. File lookup and
        // assembly preparation happen once per change, never per animation tick.
        private void RequestCoinSkinTexture(string canonicalSkin, string rawSkin)
        {
            string reqKey = _coinRequestedSkinKey;
            if (reqKey == null || reqKey == _coinSkinTriedKey || reqKey == _coinSkinTexKey) return;
            _coinSkinTriedKey = reqKey;
            string cfgDir = InFmCfg.ConfigFolder ?? BepInEx.Paths.ConfigPath;
            if (string.IsNullOrEmpty(cfgDir)) return;
            string safeRaw = rawSkin.Trim();
            if (safeRaw.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0) safeRaw = canonicalSkin;
            string candA = Path.Combine(cfgDir, "yagobi-coins", safeRaw + ".png");
            string candB = Path.Combine(cfgDir, "yagobi-coins", canonicalSkin + ".png");
            string hitPath = File.Exists(candA) ? candA : File.Exists(candB) ? candB : null;
            if (hitPath == null) return;
            try { Plugin.LoadArtworkDecoder(); } catch (Exception) { return; }
            _coinSkinTask = Task.Run(() =>
            {
                try
                {
                    byte[] bytes = File.ReadAllBytes(hitPath);
                    var aimg = new ArtworkImage("image/png", new Lazy<byte[]>(() => bytes));
                    _ = aimg.Bytes;
                    return (reqKey, aimg, ArtworkPixels.Decode(aimg, 512), (Exception)null);
                }
                catch (Exception e) { return (reqKey, (ArtworkImage)null, (ArtworkPixels)null, e.GetBaseException()); }
            });
        }

        private void PumpCoinSkinTexture()
        {
            if (!_coinSkinTask.IsCompleted) return;
            var done = _coinSkinTask;
            _coinSkinTask = null;
            if (done.IsFaulted || done.IsCanceled || done.Result.Img == null || done.Result.Key != _coinRequestedSkinKey) return;
            var tex = UploadPicture(done.Result.Img, done.Result.Pix, done.Result.Err);
            if (tex == null) return;
            _coinTexOwned.Add(tex);
            _coinSkinTex = tex;
            _coinSkinTexKey = done.Result.Key;
            _cNeedsBind = true;
        }

        private void ClearCoinSkinTextures()
        {
            _coinSkinTex = null;
            _coinSkinTexKey = _coinSkinTriedKey = _coinRawSkin = _coinRequestedSkinKey = null;
            _coinSkinTask = null;
            for (int i = 0; i < _coinTexOwned.Count; i++)
            {
                try { if (_coinTexOwned[i] != null) UnityEngine.Object.Destroy(_coinTexOwned[i]); } catch (Exception) { }
            }
            _coinTexOwned.Clear();
        }

        // ── 5. Build UI Document (once per session/match, reused) ──────────

        private IEnumerator<(string Piece, string Op)> _coinSteps;
        private Action _coinBuildAction;

        // c21: create only the real, hidden coin host while the loaded career is idle.
        // Resume that same iterator in play. No second panel, dummy host or off-thread Unity calls.
        private DateTime _coinQuietSince, _coinNextWarmCheck;
        private bool _coinWarmReady, _coinWarmFailed;
        private PanelSettings _coinWarmPanel;
        private (string, string) _coinWarmFont;
        private float _coinWarmScale;
        private double _coinLiveSlicePeak;
        private IEnumerator<int> _coinWarmProbe;

        private double _coinWarmTotalMs, _coinWarmPeakMs;
        private string _coinWarmPeakOp;
        private bool _coinDraftOwn, _coinDraftStarted;

        private bool WarmCoinMatches() => _coinObject != null && _coinSteps != null && !InFmOwnPanels && CoinDraftMatches();

        private bool CoinDraftMatches() => _coinDraftOwn == InFmOwnPanels
            && _coinWarmPanel == _sharedInFmSettings && _coinWarmFont == PanelFontKey
            && _coinBuiltThin == (_uiThin && !_moveBroken) && Mathf.Abs(_coinWarmScale - InFmTextK()) < 0.001f;

        private bool CoinIdle() => _careerLoaded && !InFmOwnPanels && !_ifAside && !_open && !_openWhenIdle
            && !_prefetching && _toastObject == null && !IsGoalCardBlockingCoin && !_controller.GameBusy() && GameHasFocus();

        // c23: CareerLoaded can already be true during FM's startup menu. Wait for
        // an actual season read and six stable seconds. Only the last input time is read.
        private const int CoinStillSeconds = 6;
        [StructLayout(LayoutKind.Sequential)]
        private struct CoinLastInput { public uint Size, Time; }
        [DllImport("user32.dll", EntryPoint = "GetLastInputInfo", ExactSpelling = true)]
        private static extern bool ReadCoinLastInput(ref CoinLastInput info);

        private UIDocument _coinMenuDoc;
        private (uint Input, IntPtr Window, int Width, int Height, int Menu, DateTime? Day) _coinStill;

        // Main thread only. Find the game document once, then sample only its top
        // level and page boundaries. No text, pixel reads, event hooks or tree walk.
        private int _coinMenuMiss;
        private bool CoinMenuStamp(out int stamp)
        {
            stamp = 0;
            if (_coinMenuDoc == null || !_coinMenuDoc.isActiveAndEnabled)
            {
                _coinMenuDoc = null;
                // Fable c26 R-2: stop the 2 s document search after 10 misses; idle input alone then gates the warm-up.
                if (_coinMenuMiss >= 10) return true;
                foreach (var doc in ActiveGameDocuments())
                    if (doc.gameObject.name == "MainUIDocument") { _coinMenuDoc = doc; break; }
                if (_coinMenuDoc == null)
                {
                    if (++_coinMenuMiss == 10) Plugin.L.LogInfo("[coin-warm] MainUIDocument not found 10x; menu sampling off (input idle only).");
                    return false;
                }
                _coinMenuMiss = 0;
            }
            var root = _coinMenuDoc.rootVisualElement;
            if (root == null || root.childCount == 0) return false;
            int count = root.childCount;
            stamp = HashCode.Combine(root.Pointer, count);
            for (int i = 0; i < Math.Min(count, 24); i++)
            {
                var child = root.ElementAt(i);
                int n = child.childCount;
                stamp = HashCode.Combine(stamp, child.Pointer, child.resolvedStyle.display, n,
                    n > 0 ? child.ElementAt(0).Pointer : IntPtr.Zero,
                    n > 1 ? child.ElementAt(n - 1).Pointer : IntPtr.Zero);
            }
            return true;
        }

        private bool CoinStillEnough(DateTime now)
        {
            try
            {
                var input = new CoinLastInput { Size = (uint)Marshal.SizeOf<CoinLastInput>() };
                if (!CoinIdle() || LiveMatch.LiveNow || (_lastShown == null && LiveHub.NoDataYet)
                    || _controller.PanelReadPending || IsDown(VkLButton) || !ReadCoinLastInput(ref input)
                    || unchecked((uint)Environment.TickCount - input.Time) < 750)
                {
                    StopCoinWarmProbe();
                    return false;
                }
                var window = GetForegroundWindow();
                int w = Screen.width, h = Screen.height;
                if (window == IntPtr.Zero || w <= 0 || h <= 0 || !CoinMenuStamp(out int menu))
                {
                    StopCoinWarmProbe();
                    _coinNextWarmCheck = now.AddSeconds(2); // loading / no observable UI
                    return false;
                }
                var sample = (input.Time, window, w, h, menu, LiveHub.GameDate);
                if (_coinQuietSince == default || sample != _coinStill)
                {
                    StopCoinWarmProbe();
                    _coinStill = sample;
                    _coinQuietSince = now;
                    return false;
                }
                return (now - _coinQuietSince).TotalSeconds >= CoinStillSeconds;
            }
            catch (Exception e)
            {
                // A disappearing UI or a missing system API must never disable the live coin.
                StopCoinWarmProbe();
                _coinMenuDoc = null;
                _coinWarmFailed = true;
                Plugin.L.LogWarning("[coin-warm] idle check skipped: " + e.Message);
                return false;
            }
        }

        private void StopCoinWarmProbe()
        {
            _coinQuietSince = default;
            if (!_coinOn || !_careerLoaded) _coinMenuDoc = null;
            if (_coinWarmProbe != null && ReferenceEquals(_coinWarmProbe, _hitchProbe)) CancelFontProbe();
            _coinWarmProbe = null;
            // Input, menu change or KO mid-stage: release only the uncommitted idle host.
            if (_coinMatchKey == null && _coinObject == null && _coinSteps != null)
            {
                _coinSteps.Dispose();
                _coinSteps = null;
                _coinWarmPanel = null;
            }
        }

        private void QueueIdleCoin(DateTime now)
        {
            if (_coinWarmFailed || now < _coinNextWarmCheck) return;
            _coinNextWarmCheck = now.AddMilliseconds(500);   // Fable c26 R-1: 2/s is enough
            if (_coinWarmReady)
            {
                if (_careerLoaded && WarmCoinMatches()) return;
                DestroyCoinDocument("warm settings changed");
            }
            if (_coinWarmProbe == null && _coinSteps == null && !CoinStillEnough(now)) return;
            _coinNextWarmCheck = now; // subsequent sliced font probes use normal queue turns
            EnqueueBuild("coin", _coinBuildAction ??= BuildInFmCoin, true);
        }

        private void BuildInFmCoin()
        {
            bool idle = _coinMatchKey == null;
            try
            {
                // Recheck after waiting in the shared queue. Never warm across a match boundary.
                if (!_coinOn || _coinBroken || _disabled || !Plugin.PanelEnabled.Value || _ifAside)
                {
                    if (idle) StopCoinWarmProbe();
                    return;
                }
                if (idle && (_coinQuietSince == default || _coinWarmReady || _coinWarmFailed || _coinObject != null
                    || LiveMatch.CardNow != null || LiveMatch.FullTimeNow != null || !CoinStillEnough(DateTime.UtcNow))) return;
                if (!idle && (IsGoalCardBlockingCoin || (_coinObject != null && _coinSteps == null))) return;
                // A different queued piece may have published a shared panel during a yield.
                if (_coinObject == null && _coinSteps != null && !CoinDraftMatches())
                {
                    DestroyCoinDocument("draft settings changed");
                    if (idle) return;
                }
                // BuildSlice can run out of time before its first MoveNext. The queue then drops the font result.
                if (_coinObject == null && (_coinSteps == null || !_coinDraftStarted) && !PrepareInFmDocument("coin"))
                {
                    if (idle) _coinWarmProbe = _hitchProbe;
                    return;
                }
                _coinWarmProbe = null;
                if (!InFmTimeLeft()) return;
                if (_coinSteps == null)
                {
                    _coinDraftStarted = false;
                    _coinCreateMs = _coinLiveSlicePeak = _coinWarmTotalMs = _coinWarmPeakMs = 0d;
                    _coinWarmPeakOp = null;
                    _coinDraftOwn = InFmOwnPanels;
                    _coinBuiltThin = _uiThin && !_moveBroken;
                    _coinWarmScale = InFmTextK();
                    _coinDraftScale = PpPanelScale();
                    _coinWarmFont = PanelFontKey;
                    _coinSteps = BuildInFmCoinSteps(_coinBuiltThin).GetEnumerator();
                }
                if (idle)
                {
                    // One stage per idle queue turn. Stop as soon as the real root is hidden.
                    long start = Stopwatch.GetTimestamp();
                    if (!_coinSteps.MoveNext()) throw new InvalidOperationException("coin host not built");
                    double ms = (Stopwatch.GetTimestamp() - start) * 1000d / Stopwatch.Frequency;
                    _sliceOp = _coinSteps.Current.Op;   // build-why-v1: name the idle step in '[infm-build]'
                    if (ms > 30d && _hitchLab) Plugin.L.LogInfo(FormattableString.Invariant($"[coin-warm] slow step {_sliceOp} {ms:0.0} ms"));
                    _coinWarmPanel = _sharedInFmSettings;
                    _coinWarmTotalMs += ms;
                    if (ms >= _coinWarmPeakMs)
                    {
                        _coinWarmPeakMs = ms;
                        _coinWarmPeakOp = _coinSteps.Current.Op;
                    }
                    if (_coinObject == null) return;
                    _coinQuietSince = default;
                    _coinMenuDoc = null;
                    _coinWarmReady = true;
                    Plugin.L.LogInfo(FormattableString.Invariant($"[coin-warm] idle CreateDocument {_coinWarmPeakMs:0.000} ms. Stable for >= {CoinStillSeconds} s."));
                    if (_hitchLab) Plugin.L.LogInfo(FormattableString.Invariant($"[coin-warm] staged total {_coinWarmTotalMs:0.000} ms, peak {_coinWarmPeakMs:0.000} ms at {_coinWarmPeakOp}."));
                    return;
                }
                long sliceStart = Stopwatch.GetTimestamp();
                bool done = BuildSlice(ref _coinSteps, "coin", nameof(BuildInFmCoin), ref _coinCreateMs);
                _coinWarmPanel = _coinObject == null ? _sharedInFmSettings : null;
                _coinLiveSlicePeak = Math.Max(_coinLiveSlicePeak, (Stopwatch.GetTimestamp() - sliceStart) * 1000d / Stopwatch.Frequency);
                if (done)
                {
                    Plugin.L.LogInfo($"In-FM coin (lab): built hidden in {_coinCreateMs:0.0} ms across queue turns.");
                    Plugin.L.LogInfo(FormattableString.Invariant($"[coin-warm] live BuildSlice peak {_coinLiveSlicePeak:0.000} ms."));
                }
            }
            catch (Exception e)
            {
                if (idle)
                {
                    _coinWarmFailed = true; // a failed optional warm-up must not disable the live piece
                    DestroyCoinDocument("warm skipped");
                    Plugin.L.LogWarning("[coin-warm] skipped: " + e.Message);
                    return;
                }
                OnInFmPieceError("coin", e, DateTime.UtcNow, ref _coinBroken, ref _coinErrMatch, ref _coinErrCount, ref _coinRetryAt);
                HideInFmCoin("error");
            }
        }

        // Eight tiny immutable textures. No per-amount/month textures and no work on bind.
        // This iterator is advanced only on the main thread by BuildSlice.
        private enum CoinPaint { Gold, Pink, Burst, MonthRing, CardGold, CardPink, GlowGold, GlowPink }
        private readonly Texture2D[] _coinPaint = new Texture2D[(int)CoinPaint.GlowPink + 1];

        private static Texture2D BakeCoinPaint(CoinPaint kind)
        {
            bool burst = kind == CoinPaint.Burst;
            bool badge = burst || kind is CoinPaint.Gold or CoinPaint.Pink or CoinPaint.MonthRing;
            bool radial = kind is CoinPaint.GlowGold or CoinPaint.GlowPink;
            bool pink = kind is CoinPaint.Pink or CoinPaint.MonthRing or CoinPaint.CardPink or CoinPaint.GlowPink;
            bool disc = badge && kind != CoinPaint.MonthRing;
            int width = burst ? 120 : disc ? 81 : 64;
            int height = burst ? 60 : badge ? width : radial ? 24 : 16;
            Texture2D tex = null;
            try
            {
                var pixels = new Color32[width * height];
                for (int y = 0; y < height; y++)
                {
                    float v = (y + .5f) / height;
                    if (disc) v = (v - .5f) * 1.5f + .5f;
                    for (int x = 0; x < width; x++)
                    {
                        float u = (x + .5f) / width;
                        if (disc) u = (u - .5f) * (burst ? 3f : 1.5f) + (burst ? 1.075f : .5f);
                        float dx = u - .5f, dy = v - .5f;
                        int rgb;
                        float alpha;
                        if (!badge)
                        {
                            // 100° A tint ending at 60%, or B's top-centre ellipse.
                            rgb = radial ? (pink ? 0x4a1020 : 0x4a3510) : (pink ? 0x1d0b10 : 0x1b1406);
                            alpha = radial ? 1f - (float)Math.Sqrt(4f * dx * dx + v * v) / .99f
                                : 1f - (u + .041f * v) / .625f;
                        }
                        else
                        {
                            float r = (float)Math.Sqrt(dx * dx + dy * dy);
                            alpha = (.50f - r) * width + .5f;
                            if (kind == CoinPaint.MonthRing)
                            {
                                // Decorative three-quarter arc, not a claim about renewal progress.
                                int rim = dx < 0f && dy < 0f ? 0x56313c : 0xff8796;
                                rgb = BlendCoinRgb(0x2a1118, rim, (r - .421875f) * width + .5f);
                            }
                            else
                            {
                                // A faint halo and three gold glints in B. No emoji glyphs.
                                if (r > .5f)
                                {
                                    rgb = pink ? 0xe5485d : 0xe0a822;
                                    float glow = Math.Max(0f, (.75f - r) * 4f);
                                    alpha = .34f * glow * glow;
                                    if (burst && u > 1f)
                                    {
                                        float spark = Math.Max(CoinSpark(u - 1.84f, v - .46f, .30f),
                                            Math.Max(CoinSpark(u - 1.39f, v - .69f, .14f), CoinSpark(u - 1.54f, v - .19f, .10f)));
                                        alpha = Math.Max(alpha, spark);
                                        rgb = 0xffda50;
                                    }
                                }
                                else
                                {
                                    float a = u - .35f, b = v - .30f;
                                    float t = (float)Math.Sqrt(a * a + b * b) / .955f;
                                    int mid = pink ? 0xe5485d : 0xe0a822;
                                    rgb = t < .55f ? BlendCoinRgb(pink ? 0xffb3bd : 0xffe9a3, mid, t / .55f)
                                        : BlendCoinRgb(mid, pink ? 0x7a1020 : 0x8a5d00, (t - .55f) / .45f);
                                    if (!pink)
                                    {
                                        // Bake the Y too, so its shape does not depend on the installed font.
                                        float side = Math.Abs(dx);
                                        float arms = Math.Max(Math.Abs(side - (.535f - v) * .68f) - .049f,
                                            Math.Max(.31f - v, v - .535f));
                                        float stem = Math.Max(side - .043f, Math.Max(.505f - v, v - .69f));
                                        rgb = BlendCoinRgb(rgb, 0x6b4300, .5f - width * Math.Min(arms, stem));
                                    }
                                }
                            }
                        }
                        pixels[(height - 1 - y) * width + x] = new Color32
                        {
                            r = (byte)(rgb >> 16), g = (byte)((rgb >> 8) & 255), b = (byte)(rgb & 255),
                            a = (byte)(255f * Math.Clamp(alpha, 0f, 1f) + .5f)
                        };
                    }
                }
                tex = new Texture2D(width, height, TextureFormat.RGBA32, false)
                    { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear };
                tex.SetPixels32(pixels);
                tex.Apply(false, false);
                return tex;
            }
            catch (Exception e)
            {
                try { if (tex != null) UnityEngine.Object.Destroy(tex); } catch (Exception) { }
                Plugin.L.LogInfo("[coin] solid fallback " + kind + " " + e.GetType().Name);
                return null;
            }
        }

        private static float CoinSpark(float x, float y, float radius)
        {
            float u = Math.Abs(x) * 1.38f, v = Math.Abs(y);
            return .5f + 40f * (radius - u - v - 1.7f * Math.Min(u, v));
        }

        private static int BlendCoinRgb(int a, int b, float f)
        {
            int w = (int)(Math.Clamp(f, 0f, 1f) * 256f);
            int rb = (((a & 0xff00ff) * (256 - w) + (b & 0xff00ff) * w) >> 8) & 0xff00ff;
            int g = (((a & 0x00ff00) * (256 - w) + (b & 0x00ff00) * w) >> 8) & 0x00ff00;
            return rb | g;
        }

        private void ClearCoinPaint()
        {
            for (int i = 0; i < _coinPaint.Length; i++)
            {
                try { if (_coinPaint[i] != null) UnityEngine.Object.Destroy(_coinPaint[i]); } catch (Exception) { }
                _coinPaint[i] = null;
            }
        }

        private static VisualElement CoinLayer(VisualElement parent)
        {
            VisualElement layer;
            try
            {
                var image = new Image();
                // The ScaleMode enum lives in an optional interop assembly.
                var prop = typeof(Image).GetProperty("scaleMode");
                if (prop?.CanWrite != true || !prop.PropertyType.IsEnum) layer = new VisualElement();
                else
                {
                    prop.SetValue(image, Enum.Parse(prop.PropertyType, "StretchToFill"));
                    layer = image;
                }
            }
            catch (Exception) { layer = new VisualElement(); }
            layer.pickingMode = PickingMode.Ignore;
            layer.style.position = new StyleEnum<Position>(Position.Absolute);
            layer.style.left = layer.style.top = layer.style.right = layer.style.bottom = new StyleLength(0f);
            parent.Add(layer);
            return layer;
        }

        private sealed class CoinBadgeView
        {
            public VisualElement Box, Art;
            public Label Number, Unit;
            public string NumberCache;
        }

        private CoinBadgeView BuildCoinBadge(bool pop)
        {
            var v = new CoinBadgeView();
            var box = v.Box = new VisualElement { pickingMode = PickingMode.Ignore };
            box.style.flexShrink = new StyleFloat(0f);
            box.style.alignItems = new StyleEnum<Align>(Align.Center);
            box.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            v.Art = CoinLayer(box);
            v.Number = GoalLabel("", CoinFs(pop ? 22f : 15f), Color.white, true);
            v.Unit = GoalLabel("개월", CoinFs(11.5f), pop ? Pc(255, 194, 202) : Color.white, true);
            v.Number.style.maxWidth = new StyleLength(new Length(95f, LengthUnit.Percent));
            box.Add(v.Number);
            box.Add(v.Unit);
            return v;
        }

        private void BindCoinBadge(CoinBadgeView v, int months, bool pop)
        {
            bool sub = months > 0;
            float size = CoinPx(!pop ? 54f : sub ? 64f : 40f);
            v.Box.style.width = v.Box.style.height = new StyleLength(size);
            v.Art.style.left = v.Art.style.right = new StyleLength(pop ? (sub ? 0f : -size) : -.25f * size);
            v.Art.style.top = v.Art.style.bottom = new StyleLength(pop && sub ? 0f : -.25f * size);
            var tex = _coinPaint[(int)(sub ? (pop ? CoinPaint.MonthRing : CoinPaint.Pink)
                : (pop ? CoinPaint.Burst : CoinPaint.Gold))];
            if (tex != null) SetPicture(v.Art, tex);
            SetIpDisplay(v.Art, tex != null);
            v.Box.style.backgroundColor = new StyleColor(tex != null ? Color.clear : sub ? Pc(190, 46, 76) : Pc(224, 168, 34));
            Round(v.Box, size * .5f);
            SetIpDisplay(v.Number, sub || tex == null);
            SetIpDisplay(v.Unit, sub);
            v.Number.style.color = new StyleColor(sub ? Color.white : Pc(107, 67, 0));
            v.Number.style.fontSize = new StyleLength(CoinFs(!sub ? 22f : pop && months < 100 ? 22f : 15f));
            SetCoinLabel(v.Number, ref v.NumberCache, sub ? ScoreText(months) : "Y");
        }

        private IEnumerable<(string Piece, string Op)> BuildInFmCoinSteps(bool thin)
        {
            _coinDraftStarted = true;
            using (var draft = new PendingDocument())
            {
                foreach (string phase in CreateDocumentSteps(OwnName + "InFmCoin", 2.65f, draft))
                    yield return ("coin", phase);
                (_coinObject, _coinRoot, _) = draft.Take(out _coinSettings);
            }
            var root = _coinRoot;
            _coinBuiltThin = thin;
            _coinRootShown = true;
            SetCoinRootShown(false);
            _coinCbs.Clear();
            root.pickingMode = PickingMode.Ignore;
            yield return ("coin", "CreateDocument");

            float fs12 = CoinFs(12f), fs11 = CoinFs(11.5f), fs13 = CoinFs(13f);
            float px = CoinPx(1f);
            float chipH = CoinChipHeight;
            float badge = Mathf.Max(14f * px, fs11 + 2.5f * px);
            _coinCardWidth = CoinWidth;
            _coinStackGap = CoinPx(19f);
            _coinFoldCount = -1;
            // Clip our own document below the reserved top band, independent of any
            // game UI. Restore root-relative coordinates for persisted drag positions.
            var safe = _coinSafe = new VisualElement { pickingMode = PickingMode.Ignore };
            safe.style.position = new StyleEnum<Position>(Position.Absolute);
            safe.style.left = safe.style.right = safe.style.bottom = new StyleLength(0f);
            safe.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
            var stage = _coinStage = new VisualElement { pickingMode = PickingMode.Ignore };
            stage.style.position = new StyleEnum<Position>(Position.Absolute);
            stage.style.left = stage.style.right = stage.style.bottom = new StyleLength(0f);
            safe.Add(stage);
            root.Add(safe);
            yield return ("coin", "BuildSafeArea");

            // (A) Coin Chip (20 px height @1080p)
            _coinChip = new VisualElement { pickingMode = PickingMode.Ignore };
            _coinChip.style.flexShrink = new StyleFloat(1f);
            _coinChip.style.maxWidth = new StyleLength(new Length(56f, LengthUnit.Percent));
            _coinChip.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
            _coinChip.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _coinChip.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _coinChip.style.alignItems = new StyleEnum<Align>(Align.Center);
            _coinChip.style.height = new StyleLength(chipH);
            _coinChip.style.backgroundColor = new StyleColor(CoinBgCol);
            _coinChip.style.borderTopWidth = _coinChip.style.borderBottomWidth = _coinChip.style.borderLeftWidth = _coinChip.style.borderRightWidth = new StyleFloat(1.25f);
            _coinChip.style.borderTopColor = _coinChip.style.borderBottomColor = _coinChip.style.borderLeftColor = _coinChip.style.borderRightColor = new StyleColor(CoinGoldCol);
            Round(_coinChip, chipH * 0.5f);
            Pad(_coinChip, 4f * px, 0f);

            _coinChipBadge = BuildYCoinCircle(badge, fs11);
            _coinChipBadge.style.marginRight = new StyleLength(5.5f);
            _coinWalletLbl = GoalLabel("0", fs12, CoinAmountCol, bold: true);
            _coinDeltaLbl = GoalLabel("", fs12, CoinGreenTxtCol, bold: true);
            _coinDeltaLbl.style.marginLeft = new StyleLength(5f);
            _coinDeltaLbl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _coinChip.Add(_coinChipBadge);
            _coinChip.Add(_coinWalletLbl);
            _coinChip.Add(_coinDeltaLbl);
            _coinWalletLbl.style.minWidth = _coinDeltaLbl.style.minWidth = new StyleLength(0f);
            _coinWalletLbl.style.flexShrink = _coinDeltaLbl.style.flexShrink = new StyleFloat(1f);
            _coinChipVisible = _coinChipGreen = false;
            _coinWalletCache = _coinDeltaCache = null;
            if (_coinShownWallet >= 0) SetCoinLabel(_coinWalletLbl, ref _coinWalletCache, FormatCoins(_coinShownWallet));
            if (_coinPlusSum > 0)
            {
                SetCoinChipGreenState(true);
                SetCoinLabel(_coinDeltaLbl, ref _coinDeltaCache, "+" + FormatCoins(_coinPlusSum));
                SetIpDisplay(_coinDeltaLbl, true);
            }
            yield return ("coin", "BuildChip");

            // Keep document art independent of the match-scoped shop PNG cache.
            for (int i = 0; i < _coinPaint.Length; i++)
            {
                _coinPaint[i] = BakeCoinPaint((CoinPaint)i);
                yield return ("coin", "BakeCoinPaint");
            }

            // (B) Centred support pop. Big achievements reuse the compact medal row.
            _coinFlashHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _coinFlashHolder.style.position = new StyleEnum<Position>(Position.Absolute);
            _coinFlashHolder.style.left = _coinFlashHolder.style.right = new StyleLength(0f);
            _coinFlashHolder.style.alignItems = new StyleEnum<Align>(Align.Center);
            _coinFlashHolder.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

            _coinFlashBox = new VisualElement { pickingMode = PickingMode.Ignore };
            _coinFlashBox.style.alignItems = new StyleEnum<Align>(Align.Center);
            _coinFlashBox.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            _coinFlashBox.style.maxWidth = new StyleLength(new Length(96f, LengthUnit.Percent));
            _coinFlashBox.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
            Try(() => _coinFlashBox.style.transformOrigin = new StyleTransformOrigin(new TransformOrigin(
                new Length(50f, LengthUnit.Percent), new Length(50f, LengthUnit.Percent), 0f)));
            _coinPopGlow = CoinLayer(_coinFlashBox);
            _coinFlashSkinImg = CoinLayer(_coinFlashBox);
            _coinFlashSkinImg.style.opacity = new StyleFloat(.18f);
            _coinFlashLedDots = new VisualElement { pickingMode = PickingMode.Ignore };
            _coinFlashLedDots.style.position = new StyleEnum<Position>(Position.Absolute);
            _coinFlashLedDots.style.left = _coinFlashLedDots.style.right = new StyleLength(8f * px);
            _coinFlashLedDots.style.bottom = new StyleLength(2f * px);
            _coinFlashLedDots.style.height = new StyleLength(2f * px);
            _coinFlashLedDots.style.backgroundColor = new StyleColor(new Color(1f, .69f, 0f, .24f));
            _coinFlashBox.Add(_coinFlashLedDots);
            yield return ("coin", "BuildFlashBox");

            _coinPopBadge = BuildCoinBadge(true);
            _coinFlashBox.Add(_coinPopBadge.Box);
            _coinPopTier = GoalLabel("", fs11, CoinDarkInk, true);
            _coinPopTier.style.position = new StyleEnum<Position>(Position.Absolute);
            _coinPopTier.style.top = new StyleLength(10f * px);
            _coinPopTier.style.right = new StyleLength(12f * px);
            Pad(_coinPopTier, 8f * px, 2f * px);
            Round(_coinPopTier, 10f * px);
            _coinFlashBox.Add(_coinPopTier);
            yield return ("coin", "BuildFlashBadge");

            _coinFlashPreLbl = GoalLabel("", CoinFs(14f), Color.white, true);
            _coinFlashPreLbl.style.marginTop = new StyleLength(4f * px);
            _coinFlashPreLbl.style.maxWidth = new StyleLength(new Length(100f, LengthUnit.Percent));
            _coinFlashBox.Add(_coinFlashPreLbl);
            var amountRow = new VisualElement { pickingMode = PickingMode.Ignore };
            amountRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            amountRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            amountRow.style.maxWidth = new StyleLength(new Length(100f, LengthUnit.Percent));
            _coinFlashMedalIcon = BuildMedalEmblem();
            _coinFlashMedalIcon.style.marginRight = new StyleLength(9f * px);
            amountRow.Add(_coinFlashMedalIcon);
            yield return ("coin", "BuildFlashEmblems");

            _coinFlashHiLbl = GoalLabel("", CoinFs(38f), CoinGoldCol, true);
            _coinFlashHiLbl.style.minWidth = new StyleLength(0f);
            _coinFlashHiLbl.style.flexShrink = new StyleFloat(1f);
            _coinFlashUnitLbl = GoalLabel("", CoinFs(16f), CoinGoldCol, true);
            _coinFlashUnitLbl.style.flexShrink = new StyleFloat(0f);
            _coinFlashUnitLbl.style.marginLeft = new StyleLength(4f * px);
            _coinFlashUnitLbl.style.marginTop = new StyleLength(14f * px);
            amountRow.Add(_coinFlashHiLbl);
            amountRow.Add(_coinFlashUnitLbl);
            _coinFlashBox.Add(amountRow);
            yield return ("coin", "BuildFlashAmount");

            _coinPopMessage = GoalLabel("", CoinFs(14f), Color.white, true);
            _coinPopMessage.style.maxWidth = new StyleLength(340f * px);
            _coinPopMessage.style.marginTop = new StyleLength(8f * px);
            _coinFlashBox.Add(_coinPopMessage);
            _coinPopReplay = GoalLabel("다시 보기 (지급 없음)", fs11, CoinDimCol, true);
            _coinPopReplay.style.marginTop = new StyleLength(4f * px);
            _coinFlashBox.Add(_coinPopReplay);
            _coinFlashHolder.Add(_coinFlashBox);
            stage.Add(_coinFlashHolder);
            _cVisible = false;
            _coinPopMessageCache = _coinPopUnitCache = _coinFlashPreCache = _coinFlashHiCache = null;
            _cNeedsBind = true;
            _cLastAlpha = _cLastScale = -1f;
            _cLastTy = -999f;
            yield return ("coin", "BuildFlash");

            // (C) A Card Stack: current card + two compact previews.
            _coinStackRight = RightBesidePp(_coinStackGap, _coinCardWidth + 16f);
            _coinStackHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _coinStackHolder.style.position = new StyleEnum<Position>(Position.Absolute);
            _coinStackHolder.style.right = new StyleLength(_coinStackRight);
            _coinStackHolder.style.alignItems = new StyleEnum<Align>(Align.FlexEnd);
            _coinStackHolder.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

            _coinStackBox = new VisualElement { pickingMode = PickingMode.Ignore };
            _coinStackBox.style.width = _coinStackBox.style.minWidth = _coinStackBox.style.maxWidth = new StyleLength(_coinCardWidth);
            _coinStackBox.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);

            _coinCardsWrap = new VisualElement { pickingMode = PickingMode.Ignore };
            _coinCardsWrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);

            var look = PieceLook("coin");
            _coinFoldLbl = null;
            Action<bool> onFold = f =>
            {
                if (_coinCardsWrap != null) SetIpDisplay(_coinCardsWrap, !f);
                if (_coinFoldLbl != null) SetIpDisplay(_coinFoldLbl, f);
                if (f)
                {
                    _coinStackBox.style.backgroundColor = new StyleColor(CoinBgCol);
                    _coinStackBox.style.borderTopWidth = _coinStackBox.style.borderRightWidth = _coinStackBox.style.borderBottomWidth = _coinStackBox.style.borderLeftWidth = new StyleFloat(1.25f);
                    _coinStackBox.style.borderTopColor = _coinStackBox.style.borderRightColor = _coinStackBox.style.borderBottomColor = _coinStackBox.style.borderLeftColor = new StyleColor(CoinBorderCol);
                    Round(_coinStackBox, 3.5f); Pad(_coinStackBox, 10f, 3f);
                }
                else
                {
                    _coinStackBox.style.backgroundColor = new StyleColor(Color.clear);
                    _coinStackBox.style.borderTopWidth = _coinStackBox.style.borderRightWidth = _coinStackBox.style.borderBottomWidth = _coinStackBox.style.borderLeftWidth = new StyleFloat(0f);
                    Pad(_coinStackBox, 0f, 0f);
                }
            };

            VisualElement nonThinHdr = null;
            if (!thin && _moveOn && !_moveBroken)
            {
                nonThinHdr = new VisualElement { pickingMode = PickingMode.Ignore };
                nonThinHdr.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                nonThinHdr.style.alignItems = new StyleEnum<Align>(Align.Center);
                nonThinHdr.style.backgroundColor = new StyleColor(CoinBgCol);
                nonThinHdr.style.borderTopWidth = nonThinHdr.style.borderRightWidth = nonThinHdr.style.borderBottomWidth = nonThinHdr.style.borderLeftWidth = new StyleFloat(1.25f);
                nonThinHdr.style.borderTopColor = nonThinHdr.style.borderRightColor = nonThinHdr.style.borderBottomColor = nonThinHdr.style.borderLeftColor = new StyleColor(CoinBorderCol);
                nonThinHdr.style.marginBottom = new StyleLength(5f);
                Round(nonThinHdr, 3.5f); Pad(nonThinHdr, 10f, 3f);
                var hdrLbl = GoalLabel("코인 · 후원", fs11, CoinDimCol, bold: true);
                hdrLbl.style.flexGrow = new StyleFloat(1f);
                nonThinHdr.Add(hdrLbl);
                _mvCoin.AttachHeader(this, nonThinHdr, _coinStackHolder, _coinStackBox, look, true, 19f, CoinStartY, _coinCardWidth, onFold);
                _coinStackBox.Add(nonThinHdr);
            }
            yield return ("coin", "BuildStack");

            for (int s = 0; s < CoinMaxActiveCards; s++)
            {
                var cv = _coinViews[s] = new CoinCardView();
                var card = cv.Card = new VisualElement { pickingMode = PickingMode.Ignore };
                bool compact = s > 0;
                card.style.width = card.style.minWidth = card.style.maxWidth = new StyleLength(_coinCardWidth);
                card.style.backgroundColor = new StyleColor(CoinBgCol);
                card.style.borderLeftWidth = new StyleFloat(4f * px);
                card.style.flexShrink = new StyleFloat(0f);
                card.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                card.style.alignItems = new StyleEnum<Align>(Align.Center);
                card.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
                Round(card, (compact ? 4f : 14f) * px);
                Pad(card, (compact ? 8f : 14f) * px, (compact ? 4f : 10f) * px);
                if (compact) card.style.marginTop = new StyleLength(4f * px);
                card.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                if (!compact)
                {
                    card.style.minHeight = new StyleLength(100f * px);
                    cv.Gradient = CoinLayer(card);
                    cv.Badge = BuildCoinBadge(false);
                    cv.Badge.Box.style.marginRight = new StyleLength(12f * px);
                    card.Add(cv.Badge.Box);
                    yield return ("coin", "BuildCardIcon");
                }
                var content = new VisualElement { pickingMode = PickingMode.Ignore };
                content.style.flexGrow = new StyleFloat(1f);
                content.style.flexShrink = new StyleFloat(1f);
                content.style.minWidth = new StyleLength(0f);
                card.Add(content);

                var head = cv.HeadRow = new VisualElement { pickingMode = PickingMode.Ignore };
                head.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                head.style.alignItems = new StyleEnum<Align>(Align.Center);
                head.style.minHeight = new StyleLength(Mathf.Max(20f * px, 1.25f * fs11));
                // Keep the hover buttons free even with long Korean names at 720p.
                if (thin || compact) head.style.paddingRight = new StyleLength(
                    Mathf.Max((compact ? 24f : 52f) * px, (compact ? 20f : 46f) / PpPanelScale()));
                var pill = cv.KindPill = new VisualElement { pickingMode = PickingMode.Ignore };
                pill.style.marginRight = new StyleLength(4f * px);
                pill.style.flexShrink = new StyleFloat(1f);
                pill.style.minWidth = new StyleLength(0f);
                Round(pill, 3f * px);
                Pad(pill, 5f * px, 0f);
                cv.KindLbl = GoalLabel("", fs11, CoinDarkInk, true);
                pill.Add(cv.KindLbl);
                cv.MinLbl = GoalLabel("", fs13, CoinDimCol, false);
                cv.MinLbl.style.flexShrink = new StyleFloat(0f);
                cv.MinLbl.style.marginRight = new StyleLength(5f * px);
                var hSp = new VisualElement { pickingMode = PickingMode.Ignore };
                hSp.style.flexGrow = new StyleFloat(1f);
                cv.MetaLbl = GoalLabel("정보창", fs11, CoinDimCol, false);
                head.Add(pill);
                head.Add(cv.MinLbl);
                head.Add(hSp);
                head.Add(cv.MetaLbl);
                if (!compact) head.Add(_coinChip);
                content.Add(head);
                yield return ("coin", "BuildCardHead");

                var l1 = cv.Line1Row = new VisualElement { pickingMode = PickingMode.Ignore };
                l1.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                l1.style.alignItems = new StyleEnum<Align>(Align.Center);
                l1.style.minHeight = new StyleLength((compact ? 18f : 28f) * px);
                cv.Pre1Lbl = GoalLabel("", fs13, CoinTextCol, false);
                cv.Hi1Lbl = GoalLabel("", fs13, CoinAmountCol, true);
                cv.Post1Lbl = GoalLabel("", fs13, CoinTextCol, true);
                cv.Pre1Lbl.style.minWidth = cv.Post1Lbl.style.minWidth = new StyleLength(0f);
                cv.Pre1Lbl.style.flexShrink = cv.Post1Lbl.style.flexShrink = new StyleFloat(1f);
                cv.Hi1Lbl.style.flexShrink = new StyleFloat(0f);
                cv.Hi1Lbl.style.maxWidth = new StyleLength(new Length(75f, LengthUnit.Percent));
                l1.Add(cv.Pre1Lbl);
                l1.Add(cv.Hi1Lbl);
                l1.Add(cv.Post1Lbl);
                content.Add(l1);
                yield return ("coin", "BuildCardBody");

                if (!compact)
                {
                    cv.Line2Lbl = GoalLabel("", fs13, CoinDimCol, false);
                    cv.Line2Lbl.style.marginTop = new StyleLength(5f * px);
                    Try(() => cv.Line2Lbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleLeft));
                    Pad(cv.Line2Lbl, 8f * px, 5f * px);
                    Round(cv.Line2Lbl, 8f * px);
                    content.Add(cv.Line2Lbl);
                    cv.Replay = GoalLabel("다시 보기 (지급 없음)", fs11, CoinDimCol, true);
                    cv.Replay.style.marginTop = new StyleLength(3f * px);
                    content.Add(cv.Replay);
                    yield return ("coin", "BuildCardMessage");

                    var track = cv.TimerTrack = new VisualElement { pickingMode = PickingMode.Ignore };
                    track.style.position = new StyleEnum<Position>(Position.Absolute);
                    track.style.left = track.style.right = track.style.bottom = new StyleLength(0f);
                    track.style.height = new StyleLength(3f * px);
                    track.style.backgroundColor = new StyleColor(Pc(255, 255, 255, .055f));
                    var fill = cv.TimerFill = new VisualElement { pickingMode = PickingMode.Ignore };
                    fill.style.height = new StyleLength(3f * px);
                    fill.style.width = new StyleLength(new Length(100f, LengthUnit.Percent));
                    fill.style.backgroundColor = new StyleColor(CoinGoldCol);
                    track.Add(fill);
                    card.Add(track);
                }

                // Cards 1 & 2 get their own hover × dismiss button (Card 0 uses _mvCoin's hover –/×)
                if (compact)
                {
                    int slotIdx = s;
                    var xb = cv.CloseBtn = BuildCoinSlotCloseBtn(look, () => DismissCoinCardAt(slotIdx));
                    card.Add(xb);
                    HoverReveal(card, xb);
                }

                _coinCardsWrap.Add(card);
                if (!compact)
                {
                    cv.Waiting = GoalLabel("", fs11, Pc(168, 176, 184), bold: true);
                    cv.Waiting.style.alignSelf = new StyleEnum<Align>(Align.FlexEnd);
                    cv.Waiting.style.marginTop = new StyleLength(6f * px);
                    cv.Waiting.style.backgroundColor = new StyleColor(Pc(10, 12, 15, .82f));
                    Round(cv.Waiting, 6f * px);
                    Pad(cv.Waiting, 7f * px, 2f * px);
                    SetIpDisplay(cv.Waiting, false);
                    _coinCardsWrap.Add(cv.Waiting);
                }
                yield return ("coin", "BuildCard");
            }

            _coinStackBox.Add(_coinCardsWrap);
            if (thin)
            {
                var bar = _mvCoin.BuildHandleBar(this, _coinStackHolder, _coinStackBox, look, "코인 알림", true, 19f, CoinStartY, _coinCardWidth, onFold);
                if (bar.childCount > 0)
                {
                    _coinFoldLbl = bar.ElementAt(0).TryCast<Label>();
                    if (_coinFoldLbl != null)
                    {
                        _coinFoldLbl.style.fontSize = new StyleLength(fs12);
                        SetIpDisplay(_coinFoldLbl, _mvCoin.Folded);
                    }
                }
                _coinStackBox.Insert(0, bar);
            }

            _coinStackHolder.Add(_coinStackBox);
            stage.Add(_coinStackHolder);
            _coinLayoutW = -1;
            FitCoinSafeArea();
            _coinStackVisible = false;
            yield return ("coin", "BuildHandle");

        }

        private VisualElement BuildYCoinCircle(float size, float fontSize)
        {
            var c = new VisualElement { pickingMode = PickingMode.Ignore };
            c.style.width = c.style.height = new StyleLength(size);
            c.style.flexShrink = new StyleFloat(0f);
            c.style.backgroundColor = new StyleColor(CoinGoldCol);
            c.style.borderTopWidth = c.style.borderBottomWidth = c.style.borderLeftWidth = c.style.borderRightWidth = new StyleFloat(1.4f);
            c.style.borderTopColor = c.style.borderBottomColor = c.style.borderLeftColor = c.style.borderRightColor = new StyleColor(CoinGoldRimCol);
            c.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => c.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Round(c, size * 0.5f);
            var y = GoalLabel("Y", fontSize, CoinDarkInk, bold: true);
            Try(() => y.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            c.Add(y);
            return c;
        }

        /// <summary>Vector UI-Toolkit medal emblem (🏅) so FM27's font never renders a missing-emoji square.</summary>
        private VisualElement BuildMedalEmblem()
        {
            var wrap = new VisualElement { pickingMode = PickingMode.Ignore };
            wrap.style.width = new StyleLength(21f);
            wrap.style.height = new StyleLength(24f);
            wrap.style.flexShrink = new StyleFloat(0f);
            wrap.style.alignItems = new StyleEnum<Align>(Align.Center);

            var ribRow = new VisualElement { pickingMode = PickingMode.Ignore };
            ribRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            ribRow.style.height = new StyleLength(6.5f);
            var rL = new VisualElement { pickingMode = PickingMode.Ignore };
            rL.style.width = new StyleLength(5.5f); rL.style.height = new StyleLength(6.5f);
            rL.style.backgroundColor = new StyleColor(new Color(0.36f, 0.48f, 0.95f, 1f));
            rL.style.marginRight = new StyleLength(1.5f); Round(rL, 1f);
            var rR = new VisualElement { pickingMode = PickingMode.Ignore };
            rR.style.width = new StyleLength(5.5f); rR.style.height = new StyleLength(6.5f);
            rR.style.backgroundColor = new StyleColor(CoinPurpleCol); Round(rR, 1f);
            ribRow.Add(rL); ribRow.Add(rR);

            var disc = new VisualElement { pickingMode = PickingMode.Ignore };
            disc.style.width = disc.style.height = new StyleLength(17.5f);
            disc.style.marginTop = new StyleLength(-1f);
            disc.style.backgroundColor = new StyleColor(CoinGoldCol);
            disc.style.borderTopWidth = disc.style.borderBottomWidth = disc.style.borderLeftWidth = disc.style.borderRightWidth = new StyleFloat(1.4f);
            disc.style.borderTopColor = disc.style.borderBottomColor = disc.style.borderLeftColor = disc.style.borderRightColor = new StyleColor(CoinGoldRimCol);
            disc.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => disc.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Round(disc, 9f);
            var star = GoalLabel("1", CoinFs(11.5f), CoinDarkInk, bold: true);
            Try(() => star.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            disc.Add(star);

            wrap.Add(ribRow);
            wrap.Add(disc);
            return wrap;
        }

        private Button BuildCoinSlotCloseBtn(InFmLook look, Action onClick)
        {
            var b = new Button { text = "×", pickingMode = PickingMode.Position };
            float sz = Mathf.Max(22f, 18f / PpPanelScale());
            b.style.position = new StyleEnum<Position>(Position.Absolute);
            b.style.top = new StyleLength(2.5f);
            b.style.right = new StyleLength(3f);
            b.style.width = b.style.height = new StyleLength(sz);
            b.style.paddingLeft = b.style.paddingRight = b.style.paddingTop = b.style.paddingBottom = new StyleLength(0f);
            b.style.marginLeft = b.style.marginRight = b.style.marginTop = b.style.marginBottom = new StyleLength(0f);
            b.style.fontSize = new StyleLength(CoinFs(12f));
            b.style.color = new StyleColor(Color.white);
            b.style.backgroundColor = new StyleColor(new Color(0.05f, 0.06f, 0.08f, 0.92f));
            b.style.borderTopWidth = b.style.borderBottomWidth = b.style.borderLeftWidth = b.style.borderRightWidth = new StyleFloat(1f);
            b.style.borderTopColor = b.style.borderBottomColor = b.style.borderLeftColor = b.style.borderRightColor = new StyleColor(new Color(look.Accent.r, look.Accent.g, look.Accent.b, 0.85f));
            Round(b, 4f);
            Try(() => b.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            Try(() => b.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold));
            if (_haveFont) Try(() => b.style.unityFontDefinition = new StyleFontDefinition(_font));
            var down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(InFmCost.Bind<PointerDownEvent>(_ => onClick()));
            b.RegisterCallback(down, TrickleDown.TrickleDown);
            _coinCbs.Add(down);
            return b;
        }

        // ── 6. Helpers, Teardown & Diagnostics ─────────────────────────────

        private void SetCoinRootShown(bool show)
        {
            if (_coinRoot == null || _coinRootShown == show) return;
            _coinRootShown = show;
            _coinRoot.style.display = new StyleEnum<DisplayStyle>(show ? DisplayStyle.Flex : DisplayStyle.None);
        }

        private void StepAsideInFmCoin(string why)
        {
            // Hide the document while FM's screen is up, preserving active cards & remaining seconds ('멈췄다 다시').
            _coinLastTick = DateTime.MinValue;
            DestroyCoinDocument(why);
        }

        private void DestroyCoinDocument(string why)
        {
            StopCoinWarmProbe();
            _coinWarmReady = false;
            _coinMenuDoc = null;
            _coinWarmPanel = null;
            _coinSteps?.Dispose();
            _coinSteps = null;
            bool had = _coinObject != null;
            try { if (_coinObject != null) UnityEngine.Object.Destroy(_coinObject); } catch (Exception) { }
            try { if (_coinSettings != null) UnityEngine.Object.Destroy(_coinSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM coin (lab): removed (" + why + ").");
            _mvCoin.Detach();
            _coinCbs.Clear();
            _coinObject = null; _coinSettings = null; _coinRoot = _coinSafe = _coinStage = null;
            _coinChip = _coinChipBadge = null; _coinWalletLbl = _coinDeltaLbl = null;
            _coinFlashHolder = _coinFlashBox = _coinFlashSkinImg = _coinFlashMedalIcon = _coinFlashLedDots = null;
            _coinPopGlow = null;
            _coinPopBadge = null;
            _coinPopTier = _coinPopMessage = _coinPopReplay = null;
            ClearCoinPaint();
            _coinFlashPreLbl = _coinFlashHiLbl = _coinFlashUnitLbl = null;
            _coinStackHolder = _coinStackBox = _coinCardsWrap = null; _coinFoldLbl = null;
            for (int i = 0; i < CoinMaxActiveCards; i++) _coinViews[i] = null;
            _coinChipVisible = _coinWalletReady = _coinStackVisible = _cVisible = false;
        }

        private void HideInFmCoin(string why)
        {
            DestroyCoinDocument(why);
            _coinActive.Clear();
            _coinQueue.Clear();
            _cPending = _cActive = null;
            _cElapsed = 0.0;
            _coinPlusSum = 0;
            _coinRolling = false;
            _coinLastTick = DateTime.MinValue;
            if (why == "off" || why == "shutdown" || why == "panel off" || why == "panel disabled" || why == "no live match" || why == "error")
            {
                _coinMatchKey = null;
                _coinSeenWalletVer = -1;
                _coinShownWallet = _coinTargetWallet = -1;
                ClearCoinSkinTextures();
            }
        }

        private void SetCoinLabel(Label label, ref string cache, string value)
        {
            value ??= "";
            if (label == null || value == cache) return;
            cache = value;
            label.text = NoEmoji(value);
            _coinUpdates++;
        }

        private static string FormatCoins(int n) => n.ToString("N0", CultureInfo.InvariantCulture);

        private static string CleanCoinText(string raw, int maxLen)
        {
            if (string.IsNullOrWhiteSpace(raw)) return "";
            string s = PlainPushText(raw).Trim();
            // Hard rule: never render win-probability wording inside FM
            if (s.IndexOf("승리 확률", StringComparison.Ordinal) >= 0
                || s.IndexOf("승리확률", StringComparison.Ordinal) >= 0
                || s.IndexOf("승률", StringComparison.Ordinal) >= 0)
                return "";
            return s.Length <= maxLen ? s : s.Substring(0, maxLen).TrimEnd();
        }

        private static string CoinKindKey(CoinEvKind k) => k switch
        {
            CoinEvKind.Don => "don",
            CoinEvKind.BigDon => "bigdon",
            CoinEvKind.Hit => "hit",
            CoinEvKind.Miss => "miss",
            CoinEvKind.YBet => "ybet",
            CoinEvKind.Ach => "ach",
            CoinEvKind.BigAch => "bigach",
            CoinEvKind.Join => "join",
            _ => "don",
        };

        private void LogCoinShown(CoinEv ev, string stage)
        {
            if (ev == null || _coinMatchLogs >= CoinMaxLogsPerMatch) return;
            _coinMatchLogs++;
            try { Plugin.L.LogInfo($"[coin] shown k={CoinKindKey(ev.Kind)} stage={stage} id={ev.Id} n={ev.Amount} months={ev.Months} replay={ev.Replay} who={(ev.Who ?? "").Length} line='{ev.Line ?? ""}'"); }   // join-empty-v1: what the card says
            catch (Exception) { }
        }

        private void LogInFmCoinMinute(DateTime now)
        {
            if (_coinLogAt == DateTime.MinValue) { _coinLogAt = now; return; }
            if ((now - _coinLogAt).TotalSeconds < 60) return;
            if (_coinOn && _coinFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM coin (lab) last minute: frames {_coinFrames}, shown {_coinShownFrames}, text updates {_coinUpdates}, " +
                    $"our work avg {_coinTicks * 1e6 / f / _coinFrames:0.0} µs/frame, worst {_coinTicksMax * 1000.0 / f:0.00} ms, build {(_coinCreateMs < 0 ? "-" : _coinCreateMs.ToString("0.0"))} ms.");
            }
            _coinLogAt = now;
            _coinTicks = _coinTicksMax = _coinFrames = _coinUpdates = _coinShownFrames = 0;
        }
    }
}

#if !INFM_COINDATA
namespace SeasonReview
{
    internal enum CoinEvKind { Don, BigDon, Hit, Miss, YBet, Ach, BigAch, Join }
    internal enum JoinEvKind { Join, Subs }
    internal sealed record JoinEv(long Id, JoinEvKind Kind, string Who, int Months, long At,
        int Delta, int Total, bool Big, int Count)
    {
        public string Quote { get; init; }
        public int Minute { get; init; } = -1;
        public bool Replay { get; init; }
    }

    internal sealed class CoinEv
    {
        public long Id;
        public long GoalReceived;
        public bool GoalPin;
        public int GoalNo = -1, GoalHs = -1, GoalAs = -1;
        public string GoalSide;
        public GoalEffectKey GoalOwner;
        public CoinEvKind Kind;
        public string Who;
        public string Line;
        public string Quote;
        public int Amount, Months;
        public bool Replay;
        public int Minute;
        public string Next;
        public int Hits, Of;
    }

    internal static class InFmCoinStore
    {
        internal const int PopCoins = 1000, PopMonths = 12;
        internal static void Consume(string body) { }
        internal static bool Enabled => false;
        internal static void Configure(bool on, bool chip, bool cards, bool flash, string fixture, bool replay = false) { }
        internal static bool TakeJoin(out JoinEv item) { item = null; return false; }
        internal static bool TryTake(ref long seenId, List<CoinEv> into) => false;
        internal static int Wallet => -1;
        internal static int WalletDelta => 0;
        internal static long WalletVersion => 0;
        internal static string FlashSkin => "";
        internal static bool ChipOn => true;
        internal static bool CardsOn => true;
        internal static bool FlashOn => true;
    }
}
#endif
