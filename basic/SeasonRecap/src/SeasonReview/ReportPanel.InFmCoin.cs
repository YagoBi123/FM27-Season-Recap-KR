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
    ///   2. A Cards (264 px wide, current event with up to 2 pending summaries): kind-colored header pill,
    ///      2 px gold/skin border on big donations, 3 px bottom timer bar (6 s, 4 s on miss), hover-pause, drag / – / ×.
    ///   3. C Flash (top-centre, 2.0 s = 0.2 s in + 1.6 s hold + 0.2 s out, bigdon &amp; bigach only):
    ///      priority Goal &gt; C &gt; A (waits while GOAL is up, max once per 20 s, overflow goes straight to A),
    ///      transitions into its A card on completion, and wears the bought FlashSkin ('fire', 'ribbon', 'board', or base).
    /// Zero win-probability text anywhere; zero cost when 'coin' is off; zero per-frame element allocations.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private enum CoinSkinKind : byte { Base = 0, Fire = 1, Ribbon = 2, Board = 3 }

        private const int CoinMaxActiveCards = 3, CoinMaxQueue = 24, CoinMaxLogsPerMatch = 30;
        // 1080p design pixels. The shared document already multiplies by InFmTextK.
        private static float CoinPx(float px) => px / InFmTextK();
        private static float CoinFs(float px) => Mathf.Max(CoinPx(px), 11.5f / PpPanelScale());
        private static float CoinWidth => Mathf.Max(CoinPx(264f), CoinFs(12f) * 21f);
        // Older partials still reference these names. No element is discovered, anchored or modified.
        private const float CoinChipGapRef = 7.5f;
        private VisualElement _coinFmEl => null;
        private void SetCoinChipVisible(bool show) { }
        private const float CoinSafeTop = 106f, CoinStartY = 176f;
        private static float CoinChipHeight => Mathf.Max(CoinPx(20f), CoinFs(12f) + CoinPx(7f));
        private const int CoinBigThreshold = 500;
        private const double CoinHoldNormal = 6.0, CoinHoldMiss = 4.0;
        private const double CoinFlashIn = 0.20, CoinFlashHold = 1.60, CoinFlashOut = 0.20, CoinFlashTotal = 2.00;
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
        private static readonly Color CoinMetaCol = new(122f / 255f, 122f / 255f, 122f / 255f, 1f);
        private static readonly Color CoinJoinCol = new(229f / 255f, 72f / 255f, 77f / 255f, 1f);       // #e5484d (구독 · 가입)
        private static readonly Color CoinDarkInk = new(20f / 255f, 18f / 255f, 14f / 255f, 1f);

        // Shop skin palettes (Section 6 of ref-13: Fire / Ribbon / Board)
        private static readonly Color SkinFireBg = new(38f / 255f, 15f / 255f, 10f / 255f, 0.97f);
        private static readonly Color SkinFireEdgeA = new(255f / 255f, 94f / 255f, 43f / 255f, 1f);     // #ff5e2b
        private static readonly Color SkinFireEdgeB = new(255f / 255f, 174f / 255f, 66f / 255f, 1f);    // #ffae42
        private static readonly Color SkinRibbonBg = new(238f / 255f, 213f / 255f, 152f / 255f, 0.98f); // #eed598
        private static readonly Color SkinRibbonEdge = new(198f / 255f, 146f / 255f, 44f / 255f, 1f);   // #c6922c
        private static readonly Color SkinRibbonCardEdge = new(230f / 255f, 190f / 255f, 90f / 255f, 1f);
        private static readonly Color SkinRibbonInk = new(32f / 255f, 22f / 255f, 8f / 255f, 1f);
        private static readonly Color SkinBoardBg = new(8f / 255f, 9f / 255f, 8f / 255f, 0.98f);        // #080908
        private static readonly Color SkinBoardEdge = new(255f / 255f, 176f / 255f, 0f / 255f, 1f);     // #ffb000
        private static readonly Color SkinBoardBezel = new(132f / 255f, 92f / 255f, 18f / 255f, 1f);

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
            public long BoundId = -1;
            public string BoundLine;
            public int BoundWaiting = -1;
            public CoinEvKind BoundKind;
            public CoinSkinKind BoundSkin;
            public string KindCache, MinCache, MetaCache, Pre1Cache, Hi1Cache, Post1Cache, Line2Cache;
            public float LastTimerPct = -1f, LastAlpha = -1f, LastSlide = -999f;
            public bool Visible, Hovered, MetaHidden;
        }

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
        private readonly List<CoinEv> _coinTakeBuf = new(8);
        private readonly List<object> _coinCbs = new(8);
        private long _coinSeenEvId;
        private float _coinStackRight, _coinCardWidth, _coinStackGap, _coinTopLimit;
        private int _coinFoldCount = -1;
        private Action _coinCloseFirst;
        private int _coinHoverTickAt;
        private bool _coinStackVisible;

        // 3. C Flash fields
        private VisualElement _coinFlashHolder, _coinFlashBox, _coinFlashSkinImg, _coinFlashCoinIcon, _coinFlashMedalIcon, _coinFlashRibbonIcon, _coinFlashLedDots;
        private Label _coinFlashPreLbl, _coinFlashHiLbl, _coinFlashUnitLbl;
        private string _coinFlashPreCache, _coinFlashHiCache, _coinFlashFullBoardText;
        private CoinEv _cPending, _cActive;
        private double _cElapsed;
        private DateTime _cLastStartedAt = DateTime.MinValue;
        private bool _cVisible, _cFirePhase;
        private float _cLastAlpha = -1f, _cLastScale = -1f, _cLastTy = -999f;
        private int _cLastBoardChars = -1;
        private CoinSkinKind _cAppliedSkin, _coinResolvedSkin;
        private string _coinRawSkin, _coinRequestedSkinKey;
        private bool _cNeedsBind;

        // 4. Optional custom skin texture (loaded at most once per match + skin id)
        private string _coinSkinTexKey, _coinSkinTriedKey;
        private Texture2D _coinSkinTex;
        private readonly List<Texture2D> _coinTexOwned = new(2);
        private Task<(string Key, ArtworkImage Img, ArtworkPixels Pix, Exception Err)> _coinSkinTask;

        // Cost diagnostics
        private long _coinTicks, _coinTicksMax, _coinFrames, _coinUpdates, _coinShownFrames;
        private double _coinCreateMs = -1;

        private bool CoinChipEnabled => InFmCoinStore.ChipOn && InFmExtraOn("coinchip")
            && (InFmCfg.HasJson ? InFmCfg.GetBool("coin", "chip", false) : _infmNamed.Contains("coinchip"));
        private bool CoinCardsEnabled => InFmCoinStore.CardsOn && (!InFmCfg.HasJson || InFmCfg.GetBool("coin", "cards", true)) && InFmExtraOn("coincards");
        private bool CoinFlashEnabled => InFmCoinStore.FlashOn && (!InFmCfg.HasJson || InFmCfg.GetBool("coin", "flash", true)) && InFmExtraOn("coinflash");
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
                if (_coinMatchKey == null || home != _coinHome || away != _coinAway)
                {
                    _coinHome = home;
                    _coinAway = away;
                    ResetCoinForNewMatch(home + "|" + away);
                }
                string mk = _coinMatchKey;

                bool wantThin = _uiThin && !_moveBroken;
                if (_coinObject != null && _coinBuiltThin != wantThin)
                    DestroyCoinDocument("thin switch");

                // Always drain new events so nothing is missed, even during a momentary pause.
                DrainIncomingCoinEvents(now);
                DrainJoinEvents();   // join-wire-v1
                if (_coinObject == null || _coinSteps != null)
                {
                    // A cold start or a settings change can miss the idle window. Keep draining
                    // events, but defer the host and remaining slices until the goal cards clear.
                    if (!IsGoalCardBlockingCoin) EnqueueBuild("coin", _coinBuildAction ??= BuildInFmCoin, true);
                    return;
                }

                bool isHt = card.HasValue && (IsHalfTimePeriod(period) || IsDressingRoomBreak(period, minStr));
                bool pausedAll = _open || _ifAside || isHt;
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
                TickCoinChip(now);

                // 2. C Flash (top-centre; Goal > C > A)
                TickCoinFlash(now, dt, skin);

                // 3. A Cards (up to 3 stacked; hover pauses countdown; drag / – / ×)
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

        private void DrainIncomingCoinEvents(DateTime now)
        {
            _coinTakeBuf.Clear();
            if (!InFmCoinStore.TryTake(ref _coinSeenEvId, _coinTakeBuf) || _coinTakeBuf.Count == 0) return;

            bool flashOn = CoinFlashEnabled;
            bool cardsOn = CoinCardsEnabled;
            for (int i = 0; i < _coinTakeBuf.Count; i++)
            {
                var ev = _coinTakeBuf[i];
                if (ev == null) continue;
                // Use the displayed amount, even if an older sender mislabeled a donation.
                // Combined small donations are one summary, never a large-donor flash.
                if (ev.Kind is CoinEvKind.Don or CoinEvKind.BigDon)
                    ev.Kind = ev.Amount >= CoinBigThreshold && !IsCoinBatch(ev.Who) ? CoinEvKind.BigDon : CoinEvKind.Don;
                bool isBig = ev.Kind == CoinEvKind.BigDon || ev.Kind == CoinEvKind.BigAch;
                if (isBig && flashOn)
                {
                    bool cooling = _cActive != null || _cPending != null
                        || (_cLastStartedAt != DateTime.MinValue && (now - _cLastStartedAt).TotalSeconds < CoinFlashCooldown);
                    if (!cooling)
                    {
                        _cPending = ev;
                        continue;
                    }
                }
                if (cardsOn) EnqueueCoinCard(ev);
            }
            _coinTakeBuf.Clear();
        }

        // Join events use a free A slot. The store already throttles repeat renewals.
        private void DrainJoinEvents()
        {
            if (_coinActive.Count + _coinQueue.Count >= CoinMaxActiveCards || !CoinCardsEnabled) return;
            if (!InFmCoinStore.TakeJoin(out var j) || j == null) return;
            // join-empty-v1 (PC c23 m3: blank dark box over the pitch, '[coin] shown k=join … n=0'): nothing to say → no card
            if (j.Kind == JoinEvKind.Subs ? j.Delta <= 0 : (string.IsNullOrWhiteSpace(j.Who) || j.Months <= 0)) { if (_coinMatchLogs < CoinMaxLogsPerMatch) { _coinMatchLogs++; Plugin.L.LogInfo($"[coin] join skipped (empty) kind={j.Kind} who={(j.Who ?? "-").Length} m={j.Months} d={j.Delta}"); } return; }
            var ev = new CoinEv { Id = -Math.Abs(j.Id) - 1, Kind = CoinEvKind.Join };
            if (j.Kind == JoinEvKind.Subs) { ev.Line = "+" + FormatCoins(j.Delta); ev.Next = "총 " + FormatCoins(j.Total) + "명"; }
            else { ev.Who = j.Who; ev.Line = (j.Months >= 12 && j.Months % 12 == 0 ? (j.Months / 12) + "년" : j.Months + "개월") + (j.Months == 1 ? " 가입" : " 구독") + (j.Count > 1 ? " 외 " + (j.Count - 1) + "명" : ""); }
            EnqueueCoinCard(ev);
        }

        private static bool IsCoinBatch(string who) => who != null && who.StartsWith("후원 ", StringComparison.Ordinal)
            && who.EndsWith("건", StringComparison.Ordinal) && who.Length > 4
            && int.TryParse(who.AsSpan(3, who.Length - 4), NumberStyles.None, CultureInfo.InvariantCulture, out int count) && count > 1;

        private void EnqueueCoinCard(CoinEv ev)
        {
            if (ev == null) return;
            // Small (<20 coin) rapid donations waiting in queue coalesce into '후원 N건 · M 코인' (ref-13 Section 1 right)
            if (ev.Kind == CoinEvKind.Don && ev.Amount > 0 && ev.Amount < 20 && string.IsNullOrWhiteSpace(ev.Line) && _coinActive.Count >= CoinMaxActiveCards && _coinQueue.Count > 0)
            {
                foreach (var q in _coinQueue)
                {
                    if (q.Kind == CoinEvKind.Don && q.Amount > 0 && (q.Amount < 20 || (q.Line != null && q.Line.StartsWith("후원 ", StringComparison.Ordinal))))
                    {
                        int prevCnt = 1;
                        if (q.Line != null && q.Line.StartsWith("후원 ", StringComparison.Ordinal))
                        {
                            int gIdx = q.Line.IndexOf("건", StringComparison.Ordinal);
                            if (gIdx > 3 && int.TryParse(q.Line.AsSpan(3, gIdx - 3), NumberStyles.Integer, CultureInfo.InvariantCulture, out int pc)) prevCnt = pc;
                        }
                        int nextCnt = prevCnt + 1;
                        q.Amount += ev.Amount;
                        q.Who = "";
                        q.Quote = null;
                        q.Minute = ev.Minute != 0 ? ev.Minute : q.Minute;
                        q.Line = "후원 " + ScoreText(nextCnt) + "건 · " + FormatCoins(q.Amount) + " 코인";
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
                if (firstRead || dw <= 0)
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

        // ── 2. C Flash (top-centre 2.0 s, Goal > C > A) ────────────────────

        private void TickCoinFlash(DateTime now, double dt, CoinSkinKind skin)
        {
            if (_coinFlashBox == null) return;
            if (!CoinFlashEnabled)
            {
                if (_cActive != null) { if (CoinCardsEnabled) EnqueueCoinCard(_cActive); _cActive = null; }
                if (_cPending != null) { if (CoinCardsEnabled) EnqueueCoinCard(_cPending); _cPending = null; }
                SetCoinFlashVisible(false);
                return;
            }

            // Priority rule: Goal card > C > A. Wait quietly while GOAL is showing.
            if (IsGoalCardBlockingCoin)
            {
                // Preserve the same animation and cooldown. A score during C must not
                // restart it from zero or dispatch the same donation twice.
                SetCoinFlashVisible(false);
                return;
            }

            if (_cActive == null && _cPending != null)
            {
                _cActive = _cPending;
                _cPending = null;
                _cElapsed = 0.0;
                _cLastStartedAt = now;
                _cLastAlpha = _cLastScale = -1f;
                _cLastTy = -999f;
                _cLastBoardChars = -1;
                _cNeedsBind = true;
                LogCoinShown(_cActive, "c");
            }

            if (_cActive == null)
            {
                SetCoinFlashVisible(false);
                return;
            }

            // A document can be recreated while a flash is in progress.
            if (_cNeedsBind)
            {
                BindCoinFlashContent(_cActive, skin);
                _cLastBoardChars = -1;
                _cNeedsBind = false;
            }
            _cElapsed += dt;
            if (_cElapsed >= CoinFlashTotal)
            {
                var finished = _cActive;
                _cActive = null;
                SetCoinFlashVisible(false);
                // Keep the partially read card. Return the last preview to the
                // front of the bounded waiting queue, without building a fourth view.
                if (CoinCardsEnabled)
                {
                    if (_coinActive.Count >= CoinMaxActiveCards)
                    {
                        int last = _coinActive.Count - 1;
                        if (_coinQueue.Count == CoinMaxQueue) _coinQueue.Dequeue();
                        int queued = _coinQueue.Count;
                        _coinQueue.Enqueue(_coinActive[last].Ev);
                        while (queued-- > 0) _coinQueue.Enqueue(_coinQueue.Dequeue());
                        _coinActive.RemoveAt(last);
                    }
                    _coinActive.Insert(0, CoinCardEntryFor(finished));
                }
                return;
            }

            SetCoinFlashVisible(true);

            // Shop skin specific 2.0 s animation (0.2 s in -> 1.6 s hold -> 0.2 s out)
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
                    scale = Mathf.Lerp(0.86f, 1.02f, ease);
                }
            }
            else if (_cElapsed > CoinFlashTotal - CoinFlashOut)
            {
                float p = Mathf.Clamp01((float)((_cElapsed - (CoinFlashTotal - CoinFlashOut)) / CoinFlashOut));
                alpha = 1f - p;
                scale = Mathf.Lerp(1f, 0.92f, p);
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

            // Board/LED skin: '글자가 한 칸씩 커짐'
            if (effSkin == CoinSkinKind.Board && !string.IsNullOrEmpty(_coinFlashFullBoardText))
            {
                int totalLen = _coinFlashFullBoardText.Length;
                int showChars = _cElapsed >= 0.44 ? totalLen : Math.Clamp(1 + (int)(_cElapsed / 0.44 * totalLen), 1, totalLen);
                if (showChars != _cLastBoardChars)
                {
                    _cLastBoardChars = showChars;
                    string part = showChars >= totalLen ? _coinFlashFullBoardText : _coinFlashFullBoardText.Substring(0, showChars);
                    SetCoinLabel(_coinFlashHiLbl, ref _coinFlashHiCache, part);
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

        private void BindCoinFlashContent(CoinEv ev, CoinSkinKind skin)
        {
            using var timer = TimeHitch("coin", nameof(BindCoinFlashContent));
            bool isAch = ev.Kind == CoinEvKind.BigAch;
            CoinSkinKind eff = isAch ? CoinSkinKind.Base : skin;
            _cAppliedSkin = eff;
            _cFirePhase = false;
            _coinFlashFullBoardText = null;

            Color bg = isAch ? new Color(24f / 255f, 18f / 255f, 36f / 255f, 0.97f)
                : eff == CoinSkinKind.Fire ? SkinFireBg
                : eff == CoinSkinKind.Ribbon ? SkinRibbonBg
                : eff == CoinSkinKind.Board ? SkinBoardBg
                : CoinBgCol;
            Color edge = isAch ? CoinPurpleCol
                : eff == CoinSkinKind.Fire ? SkinFireEdgeA
                : eff == CoinSkinKind.Ribbon ? SkinRibbonEdge
                : eff == CoinSkinKind.Board ? SkinBoardBezel
                : CoinGoldCol;
            Color mainTxt = isAch ? CoinTextCol
                : eff == CoinSkinKind.Ribbon ? SkinRibbonInk
                : eff == CoinSkinKind.Board ? SkinBoardEdge
                : CoinTextCol;
            Color hiTxt = isAch ? CoinPurpleCol
                : eff == CoinSkinKind.Fire ? SkinFireEdgeB
                : eff == CoinSkinKind.Ribbon ? SkinRibbonInk
                : eff == CoinSkinKind.Board ? SkinBoardEdge
                : CoinGoldCol;

            _coinFlashBox.style.backgroundColor = new StyleColor(bg);
            _coinFlashBox.style.borderTopWidth = _coinFlashBox.style.borderBottomWidth = _coinFlashBox.style.borderLeftWidth = _coinFlashBox.style.borderRightWidth = new StyleFloat(CoinPx(eff == CoinSkinKind.Board ? 2f : 1f));
            _coinFlashBox.style.borderTopColor = _coinFlashBox.style.borderBottomColor = _coinFlashBox.style.borderLeftColor = _coinFlashBox.style.borderRightColor = new StyleColor(edge);
            Round(_coinFlashBox, eff == CoinSkinKind.Board ? 2.5f : eff == CoinSkinKind.Ribbon ? 3f : 4f);

            bool hasCustomBg = !isAch && _coinSkinTex != null && _coinSkinTexKey == _coinRequestedSkinKey;
            if (_coinFlashSkinImg != null)
            {
                if (hasCustomBg) SetPicture(_coinFlashSkinImg, _coinSkinTex);
                SetIpDisplay(_coinFlashSkinImg, hasCustomBg);
            }

            SetIpDisplay(_coinFlashMedalIcon, isAch);
            SetIpDisplay(_coinFlashRibbonIcon, !isAch && eff == CoinSkinKind.Ribbon);
            SetIpDisplay(_coinFlashCoinIcon, !isAch && (eff == CoinSkinKind.Base || eff == CoinSkinKind.Fire));
            SetIpDisplay(_coinFlashLedDots, !isAch && eff == CoinSkinKind.Board);

            _coinFlashPreLbl.style.color = new StyleColor(mainTxt);
            _coinFlashHiLbl.style.color = new StyleColor(hiTxt);
            _coinFlashUnitLbl.style.color = new StyleColor(mainTxt);
            _coinFlashHiLbl.style.fontSize = new StyleLength(CoinFs(isAch || eff == CoinSkinKind.Board ? 15f : 19f));
            _coinFlashHiLbl.style.flexShrink = new StyleFloat(isAch || eff == CoinSkinKind.Board ? 1f : 0f);
            SetIpDisplay(_coinFlashUnitLbl, !isAch && eff != CoinSkinKind.Board);

            string who = CleanCoinText(ev.Who, 24);
            if (isAch)
            {
                string achTitle = who.Length > 0 ? who : CleanCoinText(ev.Line, 28);
                SetCoinLabel(_coinFlashPreLbl, ref _coinFlashPreCache, "업적 · ");
                SetCoinLabel(_coinFlashHiLbl, ref _coinFlashHiCache, achTitle.Length > 0 ? achTitle : "달성!");
                SetIpDisplay(_coinFlashPreLbl, true);
            }
            else if (eff == CoinSkinKind.Board)
            {
                string upWho = (who.Length > 0 ? who : "FAN").ToUpperInvariant();
                _coinFlashFullBoardText = upWho + "  +" + FormatCoins(Math.Max(0, ev.Amount));
                SetIpDisplay(_coinFlashPreLbl, false);
                SetCoinLabel(_coinFlashHiLbl, ref _coinFlashHiCache, _coinFlashFullBoardText.Substring(0, 1));
            }
            else
            {
                string prefix = who.Length > 0 ? (who + " 님 ") : "후원 ";
                SetCoinLabel(_coinFlashPreLbl, ref _coinFlashPreCache, prefix);
                SetCoinLabel(_coinFlashHiLbl, ref _coinFlashHiCache, FormatCoins(Math.Max(0, ev.Amount)));
                SetIpDisplay(_coinFlashPreLbl, true);
            }
        }

        private void SetCoinFlashVisible(bool show)
        {
            if (_coinFlashHolder == null || _cVisible == show) return;
            _cVisible = show;
            _coinFlashHolder.style.display = new StyleEnum<DisplayStyle>(show ? DisplayStyle.Flex : DisplayStyle.None);
        }

        // ── 3. A Cards (330 frame, up to 3 stacked, hover pause, drag/–/×) ─

        private void TickCoinCards(double dt, string mk, CoinSkinKind skin)
        {
            if (_coinStackHolder == null) return;
            if (!CoinCardsEnabled)
            {
                _coinActive.Clear();
                _coinQueue.Clear();
                SetCoinStackVisible(false);
                return;
            }

            // A never runs down off screen. C yields to the goal and scorer, then its
            // matching A goes to the head of the stack, followed by ordinary traffic.
            if (IsGoalCardBlockingCoin || _cActive != null || _cPending != null)
            {
                SetCoinStackVisible(false);
                return;
            }

            bool mvOn = (_moveOn || _uiThin) && !_moveBroken;
            if (mvOn && _coinStackVisible)
                _mvCoin.Tick(this, mk, true, _coinCloseFirst ??= () => DismissCoinCardAt(0));

            // Defend old saved positions too when applied before the shared mover update.
            if (_mvCoin.HasCustomPos && _mvCoin.PosY < _coinTopLimit && _coinStackHolder.style.top.value.value < _coinTopLimit)
                _coinStackHolder.style.top = new StyleLength(_coinTopLimit);
            bool folded = mvOn && _mvCoin.Folded;
            if (_coinStackVisible && !folded) UpdateCoinCardHoverFlags();
            if (_coinActive.Count > 0 && _coinStackVisible) AdvanceCoinCard(dt, folded);

            while (_coinActive.Count < CoinMaxActiveCards && _coinQueue.Count > 0)
                _coinActive.Add(CoinCardEntryFor(_coinQueue.Dequeue()));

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

            SetCoinStackVisible(true);
            int total = _coinActive.Count + _coinQueue.Count;
            if (_coinFoldLbl != null && _coinFoldCount != total)
            {
                _coinFoldCount = total;
                _coinFoldLbl.text = "코인 알림 (" + ScoreText(total) + ")";
            }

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

        private void AdvanceCoinCard(double dt, bool folded)
        {
            var current = _coinActive[0];
            var first = _coinViews[0];
            if (first.BoundId != current.Ev.Id) return;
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
            if (v.BoundWaiting != waiting)
            {
                v.BoundWaiting = waiting;
                SetCoinLabel(v.MetaLbl, ref v.MetaCache, compact ? "대기 " + ScoreText(slot)
                    + (waiting > 0 ? " +" + ScoreText(waiting) : "") : "정보창");
            }
            // Leave room for the floating controls, including when hovering a lower card.
            bool hideMeta = (compact || _coinBuiltThin) && (!_uiHover || v.Hovered
                || (!compact && (_coinViews[1].Hovered || _coinViews[2].Hovered)));
            if (!compact)
            {
                bool wallet = _coinWalletReady && !hideMeta;
                SetCoinHeaderWalletVisible(wallet);
                hideMeta |= wallet;
            }
            if (v.MetaHidden != hideMeta)
            {
                v.MetaHidden = hideMeta;
                SetIpDisplay(v.MetaLbl, !hideMeta);
            }

            bool rebind = v.BoundId != ev.Id || v.BoundKind != ev.Kind || v.BoundSkin != skin
                || (ev.Kind == CoinEvKind.Don && ev.Line != v.BoundLine);
            if (rebind)
            {
                using var timer = TimeHitch("coin", nameof(BindCoinCardSlot));
                v.BoundLine = ev.Line;
                v.BoundId = ev.Id;
                v.BoundKind = ev.Kind;
                v.BoundSkin = skin;

                Color skinBorder = SkinBorderColor(skin);
                Color pillBg, pillFg, timerCol, cardBorder = CoinBorderCol;
                float borderW = CoinPx(1f);
                string kindText;

                switch (ev.Kind)
                {
                    case CoinEvKind.BigDon:
                        kindText = "큰 후원";
                        pillBg = skin == CoinSkinKind.Fire ? SkinFireEdgeA : CoinGoldCol;
                        pillFg = CoinDarkInk;
                        timerCol = skinBorder;
                        cardBorder = skinBorder;
                        borderW = CoinPx(2f);
                        break;
                    case CoinEvKind.Don:
                        kindText = "후원";
                        pillBg = CoinGoldCol;
                        pillFg = CoinDarkInk;
                        timerCol = skin != CoinSkinKind.Base ? skinBorder : CoinGoldCol;
                        cardBorder = skin != CoinSkinKind.Base ? new Color(skinBorder.r, skinBorder.g, skinBorder.b, 0.65f) : CoinBorderCol;
                        break;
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

                v.Card.style.borderTopWidth = v.Card.style.borderRightWidth = v.Card.style.borderBottomWidth = new StyleFloat(borderW);
                v.Card.style.borderTopColor = v.Card.style.borderRightColor = v.Card.style.borderBottomColor = new StyleColor(cardBorder);
                v.Card.style.borderLeftColor = new StyleColor(timerCol);
                v.KindPill.style.backgroundColor = new StyleColor(pillBg);
                v.KindLbl.style.color = new StyleColor(pillFg);
                SetCoinLabel(v.KindLbl, ref v.KindCache, kindText);
                if (!compact) v.TimerFill.style.backgroundColor = new StyleColor(timerCol);

                string minTxt = ev.Minute < 0 ? "FT" : ev.Minute > 0 ? (ScoreText(ev.Minute) + "'") : "";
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
                case CoinEvKind.Don:
                case CoinEvKind.BigDon:
                    hi1Col = CoinAmountCol;
                    if (IsCoinBatch(who)) pre1 = who + " · ";
                    else if (line.StartsWith("후원 ", StringComparison.Ordinal) && line.Contains("건 · "))
                        pre1 = line.Substring(0, line.IndexOf("건 · ", StringComparison.Ordinal) + 4);
                    else
                    {
                        pre1 = who.Length > 0 ? who + " 님 " : "후원 ";
                        if (ev.Kind == CoinEvKind.Don && quote.Length > 0 && who.Length > 0) post1 = " 후원";
                    }
                    hi1 = amtStr + " 코인";
                    if (quote.Length > 0) line2 = "\"" + quote.Trim('\u0022', '\u201c', '\u201d') + "\"";
                    break;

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

            // (B) C Flash (top-centre, 36 real px tall @1080p)
            _coinFlashHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _coinFlashHolder.style.position = new StyleEnum<Position>(Position.Absolute);
            _coinFlashHolder.style.left = _coinFlashHolder.style.right = new StyleLength(0f);
            _coinFlashHolder.style.alignItems = new StyleEnum<Align>(Align.Center);
            _coinFlashHolder.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

            _coinFlashBox = new VisualElement { pickingMode = PickingMode.Ignore };
            _coinFlashBox.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _coinFlashBox.style.alignItems = new StyleEnum<Align>(Align.Center);
            _coinFlashBox.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            _coinFlashBox.style.minHeight = new StyleLength(36f * px);
            _coinFlashBox.style.minWidth = new StyleLength(Mathf.Max(244f * px, fs13 * 18f));
            _coinFlashBox.style.maxWidth = new StyleLength(Mathf.Max(376f * px, fs13 * 26f));
            _coinFlashBox.style.backgroundColor = new StyleColor(CoinBgCol);
            if (_clip) _coinFlashBox.style.overflow = _hidden;
            Pad(_coinFlashBox, 12f * px, 4f * px);
            Round(_coinFlashBox, 4f);
            Try(() => _coinFlashBox.style.transformOrigin = new StyleTransformOrigin(new TransformOrigin(new Length(50f, LengthUnit.Percent), new Length(50f, LengthUnit.Percent), 0f)));

            try { _coinFlashSkinImg = new Image(); } catch (Exception) { _coinFlashSkinImg = new VisualElement(); }
            _coinFlashSkinImg.pickingMode = PickingMode.Ignore;
            _coinFlashSkinImg.style.position = new StyleEnum<Position>(Position.Absolute);
            _coinFlashSkinImg.style.left = _coinFlashSkinImg.style.right = _coinFlashSkinImg.style.top = _coinFlashSkinImg.style.bottom = new StyleLength(0f);
            _coinFlashSkinImg.style.opacity = new StyleFloat(0.28f);
            _coinFlashSkinImg.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _coinFlashBox.Add(_coinFlashSkinImg);

            _coinFlashLedDots = new VisualElement { pickingMode = PickingMode.Ignore };
            _coinFlashLedDots.style.position = new StyleEnum<Position>(Position.Absolute);
            _coinFlashLedDots.style.left = _coinFlashLedDots.style.right = new StyleLength(4f);
            _coinFlashLedDots.style.bottom = new StyleLength(2f);
            _coinFlashLedDots.style.height = new StyleLength(2f);
            _coinFlashLedDots.style.backgroundColor = new StyleColor(new Color(1f, 0.69f, 0f, 0.24f));
            _coinFlashLedDots.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _coinFlashBox.Add(_coinFlashLedDots);
            yield return ("coin", "BuildFlashBox");

            _coinFlashCoinIcon = new VisualElement { pickingMode = PickingMode.Ignore };
            _coinFlashCoinIcon.style.alignItems = new StyleEnum<Align>(Align.Center);
            _coinFlashCoinIcon.style.flexShrink = new StyleFloat(0f);
            _coinFlashCoinIcon.style.backgroundColor = new StyleColor(CoinBgCol);
            _coinFlashCoinIcon.style.borderTopWidth = _coinFlashCoinIcon.style.borderBottomWidth =
                _coinFlashCoinIcon.style.borderLeftWidth = _coinFlashCoinIcon.style.borderRightWidth = new StyleFloat(px);
            _coinFlashCoinIcon.style.borderTopColor = _coinFlashCoinIcon.style.borderBottomColor =
                _coinFlashCoinIcon.style.borderLeftColor = _coinFlashCoinIcon.style.borderRightColor = new StyleColor(CoinGoldCol);
            Pad(_coinFlashCoinIcon, 5.5f * px, 2f * px);
            Round(_coinFlashCoinIcon, badge);
            _coinFlashCoinIcon.Add(BuildYCoinCircle(badge, fs11));
            _coinFlashCoinIcon.style.marginRight = new StyleLength(8f * px);
            yield return ("coin", "BuildFlashBadge");
            _coinFlashMedalIcon = BuildMedalEmblem();
            _coinFlashMedalIcon.style.marginRight = new StyleLength(9f);
            _coinFlashMedalIcon.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _coinFlashRibbonIcon = BuildRibbonEmblem();
            _coinFlashRibbonIcon.style.marginRight = new StyleLength(9f);
            _coinFlashRibbonIcon.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

            yield return ("coin", "BuildFlashEmblems");
            _coinFlashPreLbl = GoalLabel("", fs13, CoinTextCol, bold: true);
            _coinFlashPreLbl.style.minWidth = new StyleLength(0f);
            _coinFlashPreLbl.style.flexShrink = new StyleFloat(1f);
            _coinFlashHiLbl = GoalLabel("", CoinFs(19f), CoinGoldCol, bold: true);
            _coinFlashUnitLbl = GoalLabel(" 코인!", fs13, CoinTextCol, bold: true);
            _coinFlashUnitLbl.style.flexShrink = new StyleFloat(0f);

            _coinFlashBox.Add(_coinFlashCoinIcon);
            _coinFlashBox.Add(_coinFlashMedalIcon);
            _coinFlashBox.Add(_coinFlashRibbonIcon);
            _coinFlashBox.Add(_coinFlashPreLbl);
            _coinFlashBox.Add(_coinFlashHiLbl);
            _coinFlashBox.Add(_coinFlashUnitLbl);
            _coinFlashHolder.Add(_coinFlashBox);
            stage.Add(_coinFlashHolder);
            _cVisible = false;
            _coinFlashPreCache = _coinFlashHiCache = null;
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

            var look = InFmLook.MukWeb;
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
                float lineH = Mathf.Max(18f * px, 1.5f * fs12);
                card.style.width = card.style.minWidth = card.style.maxWidth = new StyleLength(_coinCardWidth);
                card.style.backgroundColor = new StyleColor(CoinBgCol);
                card.style.borderLeftWidth = new StyleFloat(4f * px);
                card.style.flexShrink = new StyleFloat(0f);
                if (_clip) card.style.overflow = _hidden;
                Round(card, 3f * px);
                if (compact) card.style.marginTop = new StyleLength(4f * px);
                card.style.paddingBottom = new StyleLength((compact ? 5f : 13f) * px);
                card.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                var head = cv.HeadRow = new VisualElement { pickingMode = PickingMode.Ignore };
                head.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                head.style.alignItems = new StyleEnum<Align>(Align.Center);
                head.style.height = new StyleLength(Mathf.Max(22f * px, 1.85f * fs11));
                head.style.borderBottomWidth = new StyleFloat(px);
                head.style.borderBottomColor = new StyleColor(CoinBorderCol);
                Pad(head, 8f * px, 0f);

                var pill = cv.KindPill = new VisualElement { pickingMode = PickingMode.Ignore };
                pill.style.backgroundColor = new StyleColor(CoinGoldCol);
                pill.style.marginRight = new StyleLength(6f * px);
                pill.style.flexShrink = new StyleFloat(0f);
                Round(pill, 2f * px); Pad(pill, 5f * px, 0f);
                pill.style.minHeight = new StyleLength(Mathf.Max(15f * px, fs11 * 1.3f));
                pill.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                cv.KindLbl = GoalLabel("후원", fs11, CoinDarkInk, bold: true);
                pill.Add(cv.KindLbl);

                cv.MinLbl = GoalLabel("", fs11, new Color(.57f, .57f, .57f, 1f), bold: true);
                cv.MinLbl.style.marginRight = new StyleLength(6f);
                var hSp = new VisualElement { pickingMode = PickingMode.Ignore };
                hSp.style.flexGrow = new StyleFloat(1f);
                cv.MetaLbl = GoalLabel("정보창", fs11, CoinMetaCol, bold: false);

                head.Add(pill);
                head.Add(cv.MinLbl);
                head.Add(hSp);
                head.Add(cv.MetaLbl);
                if (!compact) head.Add(_coinChip);
                card.Add(head);
                yield return ("coin", "BuildCardHead");

                var l1 = cv.Line1Row = new VisualElement { pickingMode = PickingMode.Ignore };
                l1.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                l1.style.alignItems = new StyleEnum<Align>(Align.Center);
                l1.style.height = new StyleLength(lineH);
                l1.style.marginTop = new StyleLength(5f * px);
                Pad(l1, 8f * px, 0f);
                cv.Pre1Lbl = GoalLabel("", fs12, CoinTextCol, bold: false);
                cv.Hi1Lbl = GoalLabel("", fs12, CoinAmountCol, bold: true);
                cv.Post1Lbl = GoalLabel("", fs12, CoinTextCol, bold: false);
                // Ellipsize the nickname/description before the amount or membership term.
                cv.Pre1Lbl.style.minWidth = cv.Post1Lbl.style.minWidth = new StyleLength(0f);
                cv.Pre1Lbl.style.flexShrink = cv.Post1Lbl.style.flexShrink = new StyleFloat(1f);
                cv.Hi1Lbl.style.flexShrink = new StyleFloat(0f);
                cv.Hi1Lbl.style.maxWidth = new StyleLength(new Length(75f, LengthUnit.Percent));
                l1.Add(cv.Pre1Lbl);
                l1.Add(cv.Hi1Lbl);
                l1.Add(cv.Post1Lbl);
                card.Add(l1);

                yield return ("coin", "BuildCardBody");
                if (!compact)
                {
                    cv.Line2Lbl = GoalLabel("", fs12, CoinDimCol, bold: false);
                    cv.Line2Lbl.style.height = new StyleLength(lineH);
                    cv.Line2Lbl.style.marginLeft = cv.Line2Lbl.style.marginRight = new StyleLength(8f * px);
                    cv.Line2Lbl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                    Try(() => cv.Line2Lbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleLeft));
                    card.Add(cv.Line2Lbl);

                    var track = cv.TimerTrack = new VisualElement { pickingMode = PickingMode.Ignore };
                    track.style.position = new StyleEnum<Position>(Position.Absolute);
                    track.style.left = track.style.right = new StyleLength(8f * px);
                    track.style.bottom = new StyleLength(5f * px);
                    track.style.height = new StyleLength(3f * px);
                    track.style.backgroundColor = new StyleColor(CoinBorderCol);
                    Round(track, 1.5f * px);
                    var fill = cv.TimerFill = new VisualElement { pickingMode = PickingMode.Ignore };
                    fill.style.height = new StyleLength(3f * px);
                    fill.style.width = new StyleLength(new Length(100f, LengthUnit.Percent));
                    fill.style.backgroundColor = new StyleColor(CoinGoldCol);
                    Round(fill, 1.5f * px);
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

        private VisualElement BuildRibbonEmblem()
        {
            var c = new VisualElement { pickingMode = PickingMode.Ignore };
            c.style.width = c.style.height = new StyleLength(20f);
            c.style.flexShrink = new StyleFloat(0f);
            c.style.backgroundColor = new StyleColor(SkinRibbonInk);
            c.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => c.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Round(c, 10f);
            var lbl = GoalLabel("Y", CoinFs(11.5f), SkinRibbonBg, bold: true);
            Try(() => lbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            c.Add(lbl);
            return c;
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
            var down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(new Action<PointerDownEvent>(_ => onClick()));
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
            _coinFlashHolder = _coinFlashBox = _coinFlashSkinImg = _coinFlashCoinIcon = _coinFlashMedalIcon = _coinFlashRibbonIcon = _coinFlashLedDots = null;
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
            try { Plugin.L.LogInfo($"[coin] shown k={CoinKindKey(ev.Kind)} stage={stage} id={ev.Id} n={ev.Amount} who={(ev.Who ?? "").Length} line='{ev.Line ?? ""}'"); }   // join-empty-v1: what the card says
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
        int Delta, int Total, bool Big, int Count);

    internal sealed class CoinEv
    {
        public long Id;
        public CoinEvKind Kind;
        public string Who;
        public string Line;
        public string Quote;
        public int Amount;
        public int Minute;
        public string Next;
        public int Hits, Of;
    }

    internal static class InFmCoinStore
    {
        internal static void Consume(string body) { }
        internal static bool Enabled => false;
        internal static void Configure(bool on, bool chip, bool cards, bool flash, string fixture) { }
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
