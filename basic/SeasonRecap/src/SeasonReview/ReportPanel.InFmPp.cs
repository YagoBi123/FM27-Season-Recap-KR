using System;
using System.Diagnostics;
using System.Globalization;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-pp-v1 (LAB, default OFF): read-only player stats board for our team drawn on FM27's right edge.
    /// Enabled via <c>[Lab] InFmPp</c> or the word <c>pp</c> in <c>BepInEx\config\yagobi-infm.txt</c>.
    /// Pre-builds 16 rows + '…' footer once per match, updates changed cells at most once per second, and hides at Half-Time.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const int PpMaxRows = 16;   // jacob 12-14 '공격수 한 명 안 보이고': all 11 + up to 5 used subs
        private const float PpWidth = 412f, PpRowHeight = 23f, PpRightX = 16f, PpTopY = 190f;

        private static readonly Color PpGreen = new Color(0.373f, 0.878f, 0.561f, 1f);
        private static readonly Color PpLime = new Color(0.659f, 0.890f, 0.388f, 1f);
        private static readonly Color PpYellow = new Color(0.961f, 0.800f, 0.271f, 1f);
        private bool _ppBlink;
        private static readonly Color PpOrangeRed = new Color(0.941f, 0.431f, 0.329f, 1f);

        private GameObject _ppObject;
        private PanelSettings _ppSettings;
        private VisualElement _ppBoard, _ppTopBand, _ppMoreRow, _ppColRow;
        private Label _ppHeaderMeta, _ppMoreLbl, _ppMinPill;
        private string _ppMinCache;

        private readonly VisualElement[] _ppRows = new VisualElement[PpMaxRows], _ppCardMark = new VisualElement[PpMaxRows], _ppRatingPill = new VisualElement[PpMaxRows];

        private readonly System.Collections.Generic.List<object> _ppChipCbs = new();   // infm-gachip-v1 paint callbacks
        private readonly VisualElement[] _ppGoalChip = new VisualElement[PpMaxRows], _ppAstChip = new VisualElement[PpMaxRows];
        // pp-ga-cols-v1 (jacob 12-14 '골 어시 너무 별루' + '골 도움 위에 써놓고 숫자가 올라가게'): two plain number columns instead of the icon chips
        private const float PpGaW = 32f, PpBodyW = 58f;
        private float PpWidthNow => PpWidth + (_ppColBody ? PpBodyW : 0f) + (_ppColFace ? PpFaceW : 0f);   // pp-body-v1: the 컨디션 column adds its own width so names are not cut (tidy: 8 columns at 372 px left names ~60 px)
        // pp-cols-pick-v1 (jacob 12-14 15:29 '원래처럼 항목 고를수있게'): which columns show, from settings 'pp.cols' (or the txt words -ppbody / -ppinj)
        private bool _ppColFace = true, _ppColPos = true, _ppColGoal = true, _ppColAst = true, _ppColCond = true, _ppColBody = true, _ppColRt = true, _ppColCard = true, _ppColInj = true;
        private readonly Label[] _ppBody = new Label[PpMaxRows], _ppInj = new Label[PpMaxRows];
        private readonly string[] _ppBodyCache = new string[PpMaxRows], _ppBodyRaw = new string[PpMaxRows];   // Fable S-1: tone only when the word changes
        private readonly byte[] _ppBodyTier = new byte[PpMaxRows];
        private readonly bool[] _ppInjState = new bool[PpMaxRows], _ppFaceHas = new bool[PpMaxRows];
        // pp-face-v1 (jacob 12-14 15:42 '이름 왼쪽에 얼굴'): a 19 px face from the scorer card's face cache, else initials
        private readonly VisualElement[] _ppFaceBox = new VisualElement[PpMaxRows], _ppFaceImg = new VisualElement[PpMaxRows];
        private readonly Label[] _ppFaceIni = new Label[PpMaxRows];
        private readonly string[] _ppFaceName = new string[PpMaxRows];
        private const float PpFaceW = 23f;
        private Label _ppSubsTag, _ppFoldLbl; private string _ppSubsTagCache; private bool _ppBuiltThin;
        private void ReadPpCols()
        {
            string csv = InFmCfg.HasJson ? InFmCfg.GetStr("pp", "cols", null) : null;
            if (csv == null)
            {
                _ppColPos = _ppColGoal = _ppColAst = _ppColRt = _ppColCard = true; _ppColFace = InFmExtraOn("ppface");
                _ppColCond = !InFmCfg.HasJson || InFmCfg.GetBool("pp", "cond", true);
                _ppColBody = InFmExtraOn("ppbody"); _ppColInj = InFmExtraOn("ppinj");
                return;
            }
            bool Has(string k) => ("," + csv + ",").IndexOf("," + k + ",", StringComparison.OrdinalIgnoreCase) >= 0;
            _ppColFace = Has("face"); _ppColPos = Has("pos"); _ppColGoal = Has("goal"); _ppColAst = Has("ast"); _ppColCond = Has("cond"); _ppColBody = Has("body"); _ppColRt = Has("rt"); _ppColCard = Has("card"); _ppColInj = Has("inj");
        }
        /// <summary>pp-body-v1: FM's word → 0 none, 1 good, 2 tired, 3 bad (same word lists as the web board's bodyTone).</summary>
        private static byte PpBodyTone(string t)
        {
            if (string.IsNullOrEmpty(t)) return 0;
            static bool Any(string s, params string[] ks) { foreach (var k in ks) if (s.IndexOf(k, StringComparison.OrdinalIgnoreCase) >= 0) return true; return false; }
            // Fable S-2: every negative list first ('불만족' holds 만족, 'unhappy' holds happy); no bare '화'
            if (Any(t, "부진", "나쁨", "좋지 않", "형편", "poor", "bad", "awful", "불만", "불안", "화남", "화가", "분노", "짜증", "실망", "위축", "긴장", "겁", "unhappy", "nervous", "angry", "frustrat", "annoy", "anxious", "subdued")) return 3;
            if (Any(t, "좋음", "훌륭", "뛰어", "good", "excellent", "great", "의욕", "자신", "좋아", "집중", "침착", "당당", "기뻐", "만족", "motivat", "confident", "focus", "happy", "calm", "delight")) return 1;
            if (Any(t, "지쳐", "피곤", "답답", "힘들", "무기력", "tired", "fatigu", "jaded", "listless")) return 2;
            return 0;
        }
        private static string PpBodyShort(string t, byte tone) =>
            string.IsNullOrEmpty(t) ? "-" : tone == 0 && t.Equals("Average", StringComparison.OrdinalIgnoreCase) ? "보통" : t.Length <= 3 ? t : tone == 1 ? "좋음" : tone == 2 ? "지침" : tone == 3 ? "나쁨" : t.Substring(0, 3);   // Fable S-3: an unknown word is not '보통'
        private readonly Label[] _ppGoalNum = new Label[PpMaxRows], _ppAstNum = new Label[PpMaxRows];
        private readonly string[] _ppGoalNumCache = new string[PpMaxRows], _ppAstNumCache = new string[PpMaxRows];
        private readonly Label[] _ppNo = new Label[PpMaxRows], _ppName = new Label[PpMaxRows], _ppGa = new Label[PpMaxRows], _ppGoalCnt = new Label[PpMaxRows], _ppAstCnt = new Label[PpMaxRows];
        private readonly Label[] _ppSub = new Label[PpMaxRows], _ppRating = new Label[PpMaxRows], _ppCond = new Label[PpMaxRows];

        private readonly string[] _ppRowRawName = new string[PpMaxRows];
        private readonly string[] _ppNoCache = new string[PpMaxRows], _ppNameCache = new string[PpMaxRows], _ppGaCache = new string[PpMaxRows];
        private readonly string[] _ppSubCache = new string[PpMaxRows], _ppRatingCache = new string[PpMaxRows], _ppCondCache = new string[PpMaxRows];
        private readonly byte[] _ppCardState = new byte[PpMaxRows], _ppRatingTier = new byte[PpMaxRows], _ppCondTier = new byte[PpMaxRows];
        private readonly int[] _ppGoalsCache = new int[PpMaxRows], _ppAssistsCache = new int[PpMaxRows];
        private bool _ppChipsOk = true, _ppChipWarned;
        private readonly bool[] _ppDimState = new bool[PpMaxRows];

        private readonly LiveMatch.PlayerSnap[] _ppBuf = new LiveMatch.PlayerSnap[24];
        private readonly int[] _ppOrder = new int[PpMaxRows];

        private bool _ppBroken, _ppVisible;
        private int _ppErrCount;
        private string _ppHomeRaw, _ppAwayRaw, _ppHeaderMetaCache, _ppMoreCache, _ppErrMatch;
        private Color _ppAppliedEdge;
        private DateTime _ppNextData = DateTime.MinValue, _ppLogAt = DateTime.MinValue, _ppRetryAt = DateTime.MinValue;

        private long _ppTicks, _ppTicksMax, _ppFrames, _ppUpdates, _ppShownFrames;
        private double _ppCreateMs = -1;

        private void TickInFmPp()
        {
            var now = DateTime.UtcNow;
            if (!_ppOn) { if (_ppObject != null) HideInFmPp("off"); return; }
            if (!CanRunInFmPiece("pp", now, ref _ppBroken, ref _ppErrMatch, ref _ppErrCount, ref _ppRetryAt)) return;

            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _ppFrames++;
                var card = LiveMatch.CardNow;
                if (card == null)
                {
                    if (_ppObject != null) HideInFmPp("no live match");
                    _ppHomeRaw = _ppAwayRaw = null;
                    return;
                }

                var raw = card.Value;
                // Hide on Half-Time (where 'ht' takes top-right), Full-Time, or when the recap panel is open.
                // prematch-v1 (jacob 12-14 15:40 '이때부터나온당'): nothing before kick-off (dressing room, talk; every row read 6.7 · 보통)
                if (_open || IsHalfTimePeriod(raw.Period) || IsFullTimePeriod(raw.Period) || IsPreKick(LiveMatch.BoardClock(raw.Min, now, false)))
                {
                    SetPpVisible(false);
                    return;
                }

                string ppKey = raw.Home + "|" + raw.Away;
                { int mm = 0; foreach (char ch in raw.Min ?? "") { if (ch < '0' || ch > '9') break; mm = mm * 10 + (ch - '0'); } if (mm >= 3) try { ProbeFmBottom(ppKey); } catch (Exception) { } }   // bottom-probe-v1 (read only, once per match)
                if (_mvPp.IsClosed(ppKey)) { SetPpVisible(false); return; }   // infm-move-v1: × = gone for this match
                if (_ppObject == null || _ppBuiltThin != (_uiThin && !_moveBroken)) { if (_ppObject != null) HideInFmPp("thin switch"); BuildInFmPp(); }
                _mvPp.Tick(this, ppKey, _ppVisible, () => SetPpVisible(false));

                var c = HoldForSpoiler(now, raw);
                bool spoilerHeld = c.Hs != raw.Hs || c.As != raw.As;

                if (now >= _ppNextData)
                {
                    _ppNextData = now.AddMilliseconds(1000);
                    c.Min = LiveMatch.BoardClock(raw.Min, now, true);
                    _ppFreshState = LiveMatch.RequestFreshPlayers(now);
                    RefreshInFmPpData(c, spoilerHeld);
                }
                if (_ppVisible) _ppShownFrames++;
            }
            catch (Exception e)
            {
                OnInFmPieceError("pp", e, now, ref _ppBroken, ref _ppErrMatch, ref _ppErrCount, ref _ppRetryAt);
                HideInFmPp("error");
            }
            finally
            {
                try
                {
                    long spent = Stopwatch.GetTimestamp() - t0;
                    if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.Pp, spent);
                    _ppTicks += spent;
                    if (spent > _ppTicksMax) _ppTicksMax = spent;
                    LogInFmPpMinute(now);
                }
                catch (Exception) { }
            }
        }

        private void RefreshInFmPpData(
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c,
            bool spoilerHeld)
        {
            if (c.Home != _ppHomeRaw || c.Away != _ppAwayRaw) { _ppHomeRaw = c.Home; _ppAwayRaw = c.Away; }

            int total = LiveMatch.CopyOurMen(_ppBuf);
            if (total <= 0) { SetPpVisible(false); return; }
            // pp-cond-diag-v1 (jacob 12-14 shot: 체력 3–4 above the web board): once a minute, what the board drew against the flags clock
            if (DateTime.UtcNow >= _ppDiagAt) { _ppDiagAt = DateTime.UtcNow.AddSeconds(60); try { Plugin.L.LogInfo("[pp-diag] board min " + c.Min + " · flags " + (LiveHub.Flags ?? "-") + " · " + _ppBuf[0].Name + " cond " + _ppBuf[0].Cond + " rt " + _ppBuf[0].Rating.ToString("0.0", CultureInfo.InvariantCulture) + " · " + (total > 3 ? _ppBuf[3].Name + " cond " + _ppBuf[3].Cond : "") + " · fresh " + _ppFreshState); } catch (Exception) { } }

            var look = _igLook;
            var edge = look.ResolveClubEdge(TryGetOurClubColor());
            if (edge != _ppAppliedEdge) { _ppAppliedEdge = edge; _ppBoard.style.borderLeftColor = new StyleColor(edge); _ppTopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.35f)); StylePpAssistChips(look, edge); }

            // Two-pass order without allocations: active on-pitch players first, subbed-off players dimmed at the bottom.
            int maxRows = InFmCfg.HasJson && InFmCfg.GetInt("pp", "rows", 16) == 11 ? 11 : PpMaxRows;
            int count = 0;
            PpWebOrder(total, maxRows, ref count);   // pp-web-order-v1 (jacob 12-14 shot vs web board): men taken off leave the board, a sub sits in the slot of the man he replaced
            if (InFmCfg.HasJson && InFmCfg.GetStr("pp", "sort", "pos") == "rat")
                for (int i = 1; i < count; i++) { int cur = _ppOrder[i], j = i - 1; while (j >= 0 && (_ppBuf[_ppOrder[j]].SubbedOff == _ppBuf[cur].SubbedOff) && _ppBuf[_ppOrder[j]].Rating < _ppBuf[cur].Rating) { _ppOrder[j + 1] = _ppOrder[j]; j--; } _ppOrder[j + 1] = cur; }

            string ppClub = ShortClub(c.MineHome ? c.Home : c.Away);
            if (_ppHeaderMeta != null) SetPpText(_ppHeaderMeta, ref _ppHeaderMetaCache, ppClub);
            if (_ppFoldLbl != null) { string ft = "선수 기록 · " + ppClub; if (_ppFoldLbl.text != ft) _ppFoldLbl.text = ft; }
            if (_ppMinPill != null)
            {
                string mn = FormatMinute(c.Min) ?? "";
                if (mn != _ppMinCache) { var mw = mn.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None; if (_ppMinPill.style.display != mw) _ppMinPill.style.display = new StyleEnum<DisplayStyle>(mw); }
                SetPpText(_ppMinPill, ref _ppMinCache, mn);
            }
            // pp-warn-v1 (jacob 12-14 idea, off with '-ppwarn'): a booked man's card blinks with a red edge (one more = off),
            // condition under 55 blinks red. Blink = once per data look (1 s), no per-frame work.
            bool warnOn = InFmExtraOn("ppwarn"); _ppBlink = !_ppBlink;

            for (int r = 0; r < PpMaxRows; r++)
            {
                bool show = r < count && !_mvPp.Folded;   // infm-move-v1: folded = header only
                var want = show ? DisplayStyle.Flex : DisplayStyle.None;
                if (_ppRows[r].style.display != want) _ppRows[r].style.display = new StyleEnum<DisplayStyle>(want);
                if (!show) { _ppRowRawName[r] = null; continue; }

                var p = _ppBuf[_ppOrder[r]];
                bool samePlayer = _ppRowRawName[r] == p.Name;
                _ppRowRawName[r] = p.Name;

                SetPpText(_ppNo[r], ref _ppNoCache[r], PpMatchPos(_ppOrder[r] < _ppPosMask.Length ? _ppPosMask[_ppOrder[r]] : 0) ?? LiveHub.PosByName(p.Name) ?? (p.No > 0 ? "#" + ScoreText(p.No) : "-"));   // pp-web-pos-v1 (jacob 12-14 shot: 'AM (…'): today's match position like the web board, a sub takes the slot of the man he replaced   // jacob 12-14: position, not shirt number
                if (!samePlayer) SetPpText(_ppName[r], ref _ppNameCache[r], PpName(p.Name));
                if (_ppColFace && _ppFaceBox[r] != null && (!samePlayer || !_ppFaceHas[r] || _ppFaceName[r] != p.Name))
                {
                    _ppFaceName[r] = p.Name;
                    string nm = p.Name?.Trim() ?? "";
                    Texture2D ft = null;
                    if (nm.Length > 0 && !_scorerFaces.TryGetValue(nm, out ft)) { string sn = ShortPerson(nm); if (sn.Length > 0) _scorerFaces.TryGetValue(sn, out ft); }
                    _ppFaceHas[r] = ft != null;
                    if (ft != null) { SetPicture(_ppFaceImg[r], ft); _ppFaceImg[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex); _ppFaceIni[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); }
                    else { _ppFaceImg[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); _ppFaceIni[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex); _ppFaceIni[r].text = PpInitials(nm); }
                }

                // Hold new goal/assist badge increments while dN spoiler hold is active; clear safely if row shifted.
                if (!spoilerHeld) BindPpGaChips(r, p.Goals, p.Assists, look);
                else if (!samePlayer) BindPpGaChips(r, 0, 0, look);

                byte cardState = !_ppColCard ? (byte)0 : p.Red ? (byte)2 : p.Yellow ? (byte)1 : (byte)0;
                if (cardState != _ppCardState[r])
                {
                    _ppCardState[r] = cardState;
                    _ppCardMark[r].style.display = new StyleEnum<DisplayStyle>(cardState > 0 ? DisplayStyle.Flex : DisplayStyle.None);
                    if (cardState > 0) _ppCardMark[r].style.backgroundColor = new StyleColor(cardState == 2 ? look.CancelEdge : PpYellow);
                    bool edgeOn = warnOn && cardState == 1;
                    _ppCardMark[r].style.borderTopWidth = _ppCardMark[r].style.borderBottomWidth = _ppCardMark[r].style.borderLeftWidth = _ppCardMark[r].style.borderRightWidth = new StyleFloat(edgeOn ? 1.5f : 0f);
                    if (edgeOn) _ppCardMark[r].style.borderTopColor = _ppCardMark[r].style.borderBottomColor = _ppCardMark[r].style.borderLeftColor = _ppCardMark[r].style.borderRightColor = new StyleColor(look.CancelEdge);
                    if (!edgeOn) _ppCardMark[r].style.opacity = new StyleFloat(1f);
                }
                if (warnOn && cardState == 1 && !p.SubbedOff) _ppCardMark[r].style.opacity = new StyleFloat(_ppBlink ? 1f : 0.35f);

                string sub = FormatSubMark(p.On > 0 ? p.On : _ppOrder[r] >= 11 ? p.Mt : 0, p.Off, p.SubbedOff);   // pp-web-order-v1: FM gives no 'on' minute → MatchTime (web: ↑10′)
                if (sub != _ppSubCache[r] && sub.Length > 0) _ppSub[r].style.backgroundColor = new StyleColor(sub[0] == '↑' ? new Color(0.16f, 0.55f, 0.32f, 1f) : new Color(0.62f, 0.20f, 0.20f, 1f));
                SetPpText(_ppSub[r], ref _ppSubCache[r], sub);
                var subWant = sub.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
                if (_ppSub[r].style.display != subWant) _ppSub[r].style.display = new StyleEnum<DisplayStyle>(subWant);

                SetPpText(_ppRating[r], ref _ppRatingCache[r], p.Rating > 0f ? p.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "-");
                byte rtTier = RatingColorTier(p.Rating);
                if (rtTier != _ppRatingTier[r]) { _ppRatingTier[r] = rtTier; _ppRating[r].style.color = new StyleColor(rtTier == 0 ? look.Dim : Color.white); _ppRatingPill[r].style.backgroundColor = new StyleColor(RatingPillBg(rtTier)); }

                bool showCond = _ppColCond;
                if (showCond) SetPpText(_ppCond[r], ref _ppCondCache[r], p.Cond > 0 ? ScoreText(p.Cond) : "-");
                byte cdTier = CondColorTier(p.Cond);
                if (warnOn && cdTier == 1 && !p.SubbedOff) { _ppCondTier[r] = 254; _ppCond[r].style.color = new StyleColor(_ppBlink ? look.CancelEdge : PpOrangeRed); }
                else if (cdTier != _ppCondTier[r]) { _ppCondTier[r] = cdTier; _ppCond[r].style.color = new StyleColor(ColorForCondTier(cdTier, look)); }

                if (_ppColBody && _ppBody[r] != null)
                {
                    if (!string.Equals(_ppBodyRaw[r], p.Body, StringComparison.Ordinal) || _ppBodyTier[r] == 255)
                    {
                    _ppBodyRaw[r] = p.Body;
                    byte bt = PpBodyTone(p.Body);
                    SetPpText(_ppBody[r], ref _ppBodyCache[r], PpBodyShort(p.Body, bt));
                    if (bt != _ppBodyTier[r]) { _ppBodyTier[r] = bt; _ppBody[r].style.color = new StyleColor(bt == 1 ? PpGreen : bt == 2 ? PpYellow : bt == 3 ? PpOrangeRed : look.Dim); }
                    }
                }
                bool inj = _ppColInj && p.Injured && !p.SubbedOff;
                if (_ppInj[r] != null && inj != _ppInjState[r]) { _ppInjState[r] = inj; _ppInj[r].style.display = new StyleEnum<DisplayStyle>(inj ? DisplayStyle.Flex : DisplayStyle.None); }

                if (p.SubbedOff != _ppDimState[r]) { _ppDimState[r] = p.SubbedOff; _ppRows[r].style.opacity = new StyleFloat(p.SubbedOff ? 0.48f : 1f); }
            }
            if (_ppSubsTag != null)
            {
                // pp-subs-tag-v1: FM's own count from the quiet tactic look when fresh, else counted from who came on (5 subs, 3 stops; half-time changes are not a stop)
                LiveMatch.OurSubsSeen(out int left, out int stops);
                if (left < 0)
                {
                    int used = 0, w0 = -1, w1 = -1, w2 = -1, wn = 0;
                    for (int i = 0; i < total; i++)
                    {
                        int on = _ppBuf[i].On; if (on <= 0) continue; used++;
                        if (on == 45 || on == 46) continue;
                        if (on != w0 && on != w1 && on != w2) { if (wn == 0) w0 = on; else if (wn == 1) w1 = on; else w2 = on; wn++; }
                    }
                    // Fable S-3: without FM's own count the limits are unknown (friendlies, extra time) → only what was used
                    SetPpText(_ppSubsTag, ref _ppSubsTagCache, "교체 " + ScoreText(used) + "명");
                }
                else SetPpText(_ppSubsTag, ref _ppSubsTagCache, _ppBuiltThin ? ("교체 " + ScoreText(left) + "/5" + (stops >= 0 ? " · " + ScoreText(stops) + "/3" : "")) : ("교체 " + ScoreText(left) + "/5" + (stops >= 0 ? " · 기회 " + ScoreText(stops) + "/3" : "")));
            }
            bool showMore = !_mvPp.Folded && total > count;
            var moreWant = showMore ? DisplayStyle.Flex : DisplayStyle.None;
            if (_ppMoreRow.style.display != moreWant) _ppMoreRow.style.display = new StyleEnum<DisplayStyle>(moreWant);
            if (showMore) SetPpText(_ppMoreLbl, ref _ppMoreCache, "…  +" + ScoreText(total - count) + "명");
            SetPpVisible(true);
        }

        private void BuildInFmPp()
        {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFmPp", 2.01f, out var own);
            _ppObject = host; _ppSettings = own;
            root.pickingMode = PickingMode.Ignore;

            var look = _igLook;
            _ppAppliedEdge = look.ResolveClubEdge(TryGetOurClubColor());

            _ppBoard = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppBoard.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _ppBoard.style.position = new StyleEnum<Position>(Position.Absolute);
            _ppBoard.style.right = new StyleLength(PpRightX);
            _ppBoard.style.top = new StyleLength(PpTopY);
            ReadPpCols();
            _ppBoard.style.width = new StyleLength(PpWidthNow * InFmCfg.ScaleFactor("pp"));
            _ppBoard.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            _ppBoard.style.backgroundColor = new StyleColor(CfgBg(new Color(look.Bg.r, look.Bg.g, look.Bg.b, 1f), "pp"));   // solid unless the settings lower it
            _ppBoard.style.borderTopWidth = _ppBoard.style.borderRightWidth = _ppBoard.style.borderBottomWidth = new StyleFloat(1f);
            _ppBoard.style.borderTopColor = _ppBoard.style.borderRightColor = _ppBoard.style.borderBottomColor = new StyleColor(look.Border);
            _ppBoard.style.borderLeftWidth = new StyleFloat(4f);
            _ppBoard.style.borderLeftColor = new StyleColor(_ppAppliedEdge);
            if (_clip) _ppBoard.style.overflow = _hidden;
            Round(_ppBoard, 8f); Pad(_ppBoard, 8f, 6f);
            bool thin = _ppBuiltThin = _uiThin && !_moveBroken;
            float minFs = 12f / PpPanelScale();
            float ppRowH = thin ? Mathf.Max(25f, minFs + 7.5f) : PpRowHeight;
            float ppColFs = thin ? Mathf.Max(14.5f, minFs) : 13.5f;
            float ppPosFs = thin ? Mathf.Max(15f, minFs) : 13.5f;
            float ppNameFs = thin ? Mathf.Max(16.5f, minFs) : 15f;
            float ppNumFs = thin ? Mathf.Max(16.5f, minFs) : 15f;
            float ppPosW = thin ? Mathf.Max(46f, Mathf.Ceil(minFs * 2.95f)) : 44f;
            float ppAstW = thin ? Mathf.Max(34f, Mathf.Ceil(minFs * 2.0f)) : PpGaW;
            float ppCondW = thin ? Mathf.Max(48f, Mathf.Ceil(minFs * 2.8f)) : PpNumW;
            float ppBodyW = thin ? Mathf.Max(58f, Mathf.Ceil(minFs * 4.0f)) : PpBodyW;   // pp-cond-w-v1 (jacob 17:14 '컨디션도 짤려나와': 3-letter words cut to '평…')
            float faceBoxSz = thin ? Mathf.Max(21f, minFs + 3f) : 19f;
            if (thin) { Round(_ppBoard, _weblookOn ? 4f : 8f); Pad(_ppBoard, 8f, 5f); }

            _ppTopBand = new VisualElement { pickingMode = PickingMode.Ignore }; _ppTopBand.style.height = new StyleLength(2f); _ppTopBand.style.marginBottom = new StyleLength(4f);
            _ppTopBand.style.backgroundColor = new StyleColor(new Color(_ppAppliedEdge.r, _ppAppliedEdge.g, _ppAppliedEdge.b, 0.35f)); if (thin || _weblookOn) _ppTopBand.style.display = DisplayStyle.None; _ppBoard.Add(_ppTopBand);

            Action<bool> onPpFold = f => {
                if (f) { for (int r = 0; r < PpMaxRows; r++) if (_ppRows[r] != null) _ppRows[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); if (_ppMoreRow != null) _ppMoreRow.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); }
                else _ppNextData = DateTime.MinValue;
                if (_ppColRow != null) _ppColRow.style.display = new StyleEnum<DisplayStyle>(f ? DisplayStyle.None : DisplayStyle.Flex);
            };
            _ppFoldLbl = null; _ppHeaderMeta = null; _ppMinPill = null;
            _ppSubsTag = GoalLabel("", thin ? Mathf.Max(12f, minFs) : 12.5f, look.Dim, bold: true); _ppSubsTag.style.flexShrink = new StyleFloat(0f); _ppSubsTag.style.marginLeft = new StyleLength(6f); _ppSubsTagCache = null;
            if (thin)
            {
                var bar = _mvPp.BuildHandleBar(this, _ppBoard, _ppBoard, look, "선수 기록", true, PpRightX, PpTopY, PpWidthNow, onPpFold);
                if (bar.childCount > 0 && bar.ElementAt(0) is Label fl) { _ppFoldLbl = fl; fl.style.fontSize = new StyleLength(Mathf.Max(15f, minFs)); }
                _ppBoard.Add(bar);
            }
            else
            {
                var header = new VisualElement { pickingMode = PickingMode.Ignore };
                header.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); header.style.alignItems = new StyleEnum<Align>(Align.Center);
                header.style.height = new StyleLength(PpRowHeight + 2f); header.style.marginBottom = new StyleLength(3f);
                header.style.borderBottomWidth = new StyleFloat(1f); header.style.borderBottomColor = new StyleColor(look.Divider);
                var title = GoalLabel("선수 기록", 14f, look.Dim, bold: true);
                _ppHeaderMeta = GoalLabel("", 16f, look.Text, bold: true); _ppHeaderMeta.style.marginLeft = new StyleLength(6f); _ppHeaderMeta.style.flexShrink = new StyleFloat(1f);
                _ppMinPill = GoalLabel("", 13.5f, look.Light ? Color.white : new Color(0.08f, 0.08f, 0.1f, 1f), bold: true);
                _ppMinPill.style.backgroundColor = new StyleColor(look.Accent); Round(_ppMinPill, 4f); Pad(_ppMinPill, 5f, 1f);
                _ppMinPill.style.marginLeft = new StyleLength(7f); _ppMinPill.style.flexShrink = new StyleFloat(0f); _ppMinPill.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                var hsp = new VisualElement { pickingMode = PickingMode.Ignore }; hsp.style.flexGrow = new StyleFloat(1f);
                header.Add(title); header.Add(_ppHeaderMeta); header.Add(_ppMinPill); header.Add(hsp); header.Add(_ppSubsTag);
                _mvPp.AttachHeader(this, header, _ppBoard, _ppBoard, look, true, PpRightX, PpTopY, PpWidthNow, onPpFold);
                _ppBoard.Add(header);
            }

            var hRating = GoalLabel("평점", ppColFs, look.Dim, bold: true);
            hRating.style.width = new StyleLength(PpNumW); hRating.style.marginLeft = new StyleLength(3f); hRating.style.flexShrink = new StyleFloat(0f);
            Try(() => hRating.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            var hCond = GoalLabel("체력%", ppColFs, look.Dim, bold: true);
            hCond.style.width = new StyleLength(ppCondW); hCond.style.marginLeft = new StyleLength(3f); hCond.style.flexShrink = new StyleFloat(0f);
            Try(() => hCond.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));

            var cols = _ppColRow = new VisualElement { pickingMode = PickingMode.Ignore };
            cols.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); cols.style.alignItems = new StyleEnum<Align>(Align.Center);
            Pad(cols, 3f, 0f);
            cols.style.height = new StyleLength(thin ? Mathf.Max(23f, minFs + 5f) : 21f); Round(cols, 3f);
            cols.style.backgroundColor = new StyleColor(new Color(look.Text.r, look.Text.g, look.Text.b, 0.06f));
            cols.style.marginBottom = new StyleLength(1f);
            var hPos = GoalLabel("포지션", ppColFs, look.Dim, bold: true);
            hPos.style.width = new StyleLength(ppPosW); hPos.style.marginRight = new StyleLength(4f); hPos.style.flexShrink = new StyleFloat(0f);
            var hNameWrap = new VisualElement { pickingMode = PickingMode.Ignore }; hNameWrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); hNameWrap.style.alignItems = new StyleEnum<Align>(Align.Center); hNameWrap.style.flexGrow = new StyleFloat(1f);
            var hName = GoalLabel("선수", ppColFs, look.Dim, bold: true);
            hNameWrap.Add(hName); if (thin) hNameWrap.Add(_ppSubsTag);
            var hGoal = GoalLabel("골", ppColFs, look.Dim, bold: true); hGoal.style.width = new StyleLength(PpGaW); hGoal.style.marginLeft = new StyleLength(3f); hGoal.style.flexShrink = new StyleFloat(0f);
            Try(() => hGoal.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            var hAst = GoalLabel("도움", ppColFs, look.Dim, bold: true); hAst.style.width = new StyleLength(ppAstW); hAst.style.marginLeft = new StyleLength(3f); hAst.style.flexShrink = new StyleFloat(0f);
            Try(() => hAst.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            var hBody = GoalLabel("컨디션", thin ? Mathf.Max(13.5f, minFs) : 12.5f, look.Dim, bold: true); hBody.style.width = new StyleLength(ppBodyW); hBody.style.marginLeft = new StyleLength(3f); hBody.style.flexShrink = new StyleFloat(0f);
            Try(() => hBody.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            static void Show(VisualElement e, bool on) { if (e != null && !on) e.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); }
            Show(hPos, _ppColPos); Show(hGoal, _ppColGoal); Show(hAst, _ppColAst); Show(hCond, _ppColCond); Show(hBody, _ppColBody); Show(hRating, _ppColRt);
            var hFace = new VisualElement { pickingMode = PickingMode.Ignore }; hFace.style.width = new StyleLength(thin ? faceBoxSz + 4f : PpFaceW); hFace.style.flexShrink = new StyleFloat(0f); Show(hFace, _ppColFace);
            cols.Add(hPos); cols.Add(hFace); cols.Add(hNameWrap); cols.Add(hGoal); cols.Add(hAst); cols.Add(hCond); cols.Add(hBody); cols.Add(hRating);
            if (_mvPp.Folded) cols.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _ppBoard.Add(cols);

            for (int r = 0; r < PpMaxRows; r++)
            {
                var row = new VisualElement { pickingMode = PickingMode.Ignore };
                row.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                row.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                row.style.alignItems = new StyleEnum<Align>(Align.Center);
                row.style.height = new StyleLength(ppRowH);
                row.style.borderBottomWidth = new StyleFloat(1f);
                row.style.borderBottomColor = new StyleColor(new Color(look.Divider.r, look.Divider.g, look.Divider.b, 0.45f));
                Round(row, 3f); Pad(row, 3f, 0f);

                _ppNo[r] = GoalLabel("", ppPosFs, look.Dim, bold: true);
                _ppNo[r].style.width = new StyleLength(ppPosW); _ppNo[r].style.marginRight = new StyleLength(4f); _ppNo[r].style.flexShrink = new StyleFloat(0f);
                Try(() => _ppNo[r].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleLeft));

                _ppName[r] = GoalLabel("", ppNameFs, look.Text, bold: true);
                _ppName[r].style.maxWidth = new StyleLength(176f); _ppName[r].style.minWidth = new StyleLength(thin ? 64f : 78f); _ppName[r].style.flexShrink = new StyleFloat(1f);
                var sp = new VisualElement { pickingMode = PickingMode.Ignore }; sp.style.flexGrow = new StyleFloat(1f);

                _ppGoalChip[r] = BuildPpIconChip(look, isGoal: true, _ppAppliedEdge, out _ppGoalCnt[r]);
                _ppAstChip[r] = BuildPpIconChip(look, isGoal: false, _ppAppliedEdge, out _ppAstCnt[r]);

                _ppGa[r] = GoalLabel("", thin ? Mathf.Max(15.5f, minFs) : 14f, look.Accent, bold: true);
                _ppGa[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); _ppGa[r].style.marginLeft = new StyleLength(3f); _ppGa[r].style.flexShrink = new StyleFloat(0f);

                var cardMark = new VisualElement { pickingMode = PickingMode.Ignore };
                cardMark.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                cardMark.style.width = new StyleLength(thin ? 8f : 7f); cardMark.style.height = new StyleLength(thin ? 11f : 10f);
                cardMark.style.marginLeft = new StyleLength(5f); cardMark.style.flexShrink = new StyleFloat(0f);
                Round(cardMark, 1.5f); _ppCardMark[r] = cardMark;

                _ppSub[r] = GoalLabel("", 12f, Color.white, bold: true);   // pp-sub-mark-v1 (jacob 12-14 '언제 들어왔는지랑 교체마크'): a green ↑ / red ↓ pill with the minute, right after the name
                _ppSub[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                _ppSub[r].style.marginLeft = new StyleLength(5f); _ppSub[r].style.height = new StyleLength(15f); Round(_ppSub[r], 3f);
                _ppSub[r].style.paddingLeft = _ppSub[r].style.paddingRight = new StyleLength(4f); Try(() => _ppSub[r].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                _ppSub[r].style.flexShrink = new StyleFloat(0f);

                var rPill = _ppRatingPill[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                rPill.style.width = new StyleLength(PpNumW); rPill.style.height = new StyleLength(thin ? Mathf.Max(21f, minFs + 4f) : 19f); rPill.style.marginLeft = new StyleLength(3f); rPill.style.flexShrink = new StyleFloat(0f);
                rPill.style.alignItems = new StyleEnum<Align>(Align.Center); Try(() => rPill.style.justifyContent = new StyleEnum<Justify>(Justify.Center)); Round(rPill, 4f);
                _ppRating[r] = GoalLabel("-", ppNumFs, look.Dim, bold: true); Try(() => _ppRating[r].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter)); rPill.Add(_ppRating[r]);

                _ppCond[r] = GoalLabel("-", ppNumFs, look.Dim, bold: true);
                _ppCond[r].style.width = new StyleLength(ppCondW); _ppCond[r].style.marginLeft = new StyleLength(3f); _ppCond[r].style.flexShrink = new StyleFloat(0f);
                Try(() => _ppCond[r].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));

                _ppGoalNum[r] = GoalLabel("-", ppNumFs, look.Dim, bold: true); _ppGoalNum[r].style.width = new StyleLength(PpGaW); _ppGoalNum[r].style.marginLeft = new StyleLength(3f); _ppGoalNum[r].style.flexShrink = new StyleFloat(0f);
                Try(() => _ppGoalNum[r].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                _ppAstNum[r] = GoalLabel("-", ppNumFs, look.Dim, bold: true); _ppAstNum[r].style.width = new StyleLength(ppAstW); _ppAstNum[r].style.marginLeft = new StyleLength(3f); _ppAstNum[r].style.flexShrink = new StyleFloat(0f);
                Try(() => _ppAstNum[r].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                _ppGoalNumCache[r] = _ppAstNumCache[r] = null;
                var injL = _ppInj[r] = GoalLabel("+", 12f, Color.white, bold: true);   // pp-inj-v1 + PC 38a916db (FM font has no ✚ → □): white + on an orange square
                injL.style.backgroundColor = new StyleColor(PpOrangeRed); injL.style.width = injL.style.height = new StyleLength(13f); Round(injL, 2f); Try(() => injL.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                injL.style.marginLeft = new StyleLength(4f); injL.style.flexShrink = new StyleFloat(0f); injL.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                _ppBody[r] = GoalLabel("-", ppPosFs, look.Dim, bold: true); _ppBody[r].style.width = new StyleLength(ppBodyW); _ppBody[r].style.marginLeft = new StyleLength(3f); _ppBody[r].style.flexShrink = new StyleFloat(0f);
                Try(() => _ppBody[r].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                Show(_ppNo[r], _ppColPos); Show(_ppGoalNum[r], _ppColGoal); Show(_ppAstNum[r], _ppColAst); Show(_ppCond[r], _ppColCond); Show(_ppBody[r], _ppColBody); Show(rPill, _ppColRt);
                _ppBodyCache[r] = _ppBodyRaw[r] = null; _ppBodyTier[r] = 255; _ppInjState[r] = false;
                var fb = _ppFaceBox[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                fb.style.width = fb.style.height = new StyleLength(faceBoxSz); fb.style.marginRight = new StyleLength(4f); fb.style.flexShrink = new StyleFloat(0f);
                fb.style.backgroundColor = new StyleColor(look.CloseBg); Round(fb, faceBoxSz * 0.5f); fb.style.overflow = _hidden;
                fb.style.alignItems = new StyleEnum<Align>(Align.Center); Try(() => fb.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                var fi = _ppFaceImg[r] = new VisualElement { pickingMode = PickingMode.Ignore }; fi.style.position = new StyleEnum<Position>(Position.Absolute); fi.style.left = fi.style.top = fi.style.right = fi.style.bottom = new StyleLength(0f); fi.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                var fn = _ppFaceIni[r] = GoalLabel("", thin ? Mathf.Max(12f, minFs) : 9.5f, look.Dim, bold: true); Try(() => fn.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                fb.Add(fi); fb.Add(fn); Show(fb, _ppColFace); _ppFaceHas[r] = false; _ppFaceName[r] = null;
                row.Add(_ppNo[r]); row.Add(fb); row.Add(_ppName[r]); row.Add(cardMark); row.Add(injL); row.Add(_ppSub[r]); row.Add(sp); row.Add(_ppGoalNum[r]); row.Add(_ppAstNum[r]);   // pp-card-name-v1 (jacob 12-14 '카드받는거 이름 오른쪽에')
                row.Add(_ppCond[r]); row.Add(_ppBody[r]); row.Add(rPill);   // pp-swap-v1 + pp-body-v1
                _ppBoard.Add(_ppRows[r] = row);

                _ppRowRawName[r] = _ppNoCache[r] = _ppNameCache[r] = _ppGaCache[r] = _ppSubCache[r] = _ppRatingCache[r] = _ppCondCache[r] = null;
                _ppCardState[r] = _ppRatingTier[r] = _ppCondTier[r] = 255;
                _ppGoalsCache[r] = _ppAssistsCache[r] = -1;
                _ppDimState[r] = false;
            }

            _ppMoreRow = new VisualElement { pickingMode = PickingMode.Ignore }; _ppMoreRow.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _ppMoreRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); _ppMoreRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ppMoreRow.style.height = new StyleLength(20f); Pad(_ppMoreRow, 4f, 0f);
            _ppMoreLbl = GoalLabel("…", Mathf.Max(18f, 12f / PpPanelScale()), look.Dim, bold: true); _ppMoreRow.Add(_ppMoreLbl); _ppBoard.Add(_ppMoreRow);
            root.Add(_ppBoard);
            _ppVisible = false; _ppHeaderMetaCache = _ppMoreCache = _ppMinCache = null; _ppNextData = DateTime.MinValue;
            _ppCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM pp (lab): built inside FM in {_ppCreateMs:0.0} ms, {how}.");
        }

        private const float PpNumW = 46f;
        // jacob 12-14 '이름 짤리는거': long names become 'J. Stansfield' (first initial + the rest), never cut mid-word under 18 chars
        private static string PpInitials(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return "";
            var w = name.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            return w.Length == 1 ? w[0].Substring(0, 1).ToUpperInvariant() : (w[0].Substring(0, 1) + w[w.Length - 1].Substring(0, 1)).ToUpperInvariant();
        }

        private string _ppFreshState;
        private DateTime _ppDiagAt = DateTime.MinValue;
        private readonly int[] _ppPosMask = new int[32];   // by _ppBuf index
        private readonly bool[] _ppUsed = new bool[32];
        private static readonly (int Bit, string Name)[] PpPosBits = { (1, "GK"), (2, "SW"), (4, "DR"), (8, "DL"), (16, "DC"), (32, "WBR"), (64, "WBL"), (128, "DM"), (256, "MR"), (512, "ML"), (1024, "MC"), (2048, "AMR"), (4096, "AML"), (8192, "AMC"), (16384, "ST") };
        /// <summary>pp-web-pos-v1: the web board's position word from FM's match position mask (mcBitPos + POS in mod-pptab.js); null when none.</summary>
        private static string PpMatchPos(int mask)
        {
            if (mask <= 0) return null; int n = mask % 32768;
            for (int i = 0; i < PpPosBits.Length; i++) if ((n & PpPosBits[i].Bit) != 0) return PpPosBits[i].Name;
            return null;
        }
        /// <summary>pp-web-order-v1: the eleven on the pitch in FM's order; a man taken off gives his row to the sub who came on that minute
        /// (the web board does the same), unmatched subs go after; men taken off are not listed. Fills _ppOrder / _ppPosMask.</summary>
        private void PpWebOrder(int total, int maxRows, ref int count)
        {
            int n = Math.Min(total, _ppUsed.Length);
            for (int i = 0; i < n; i++) _ppUsed[i] = false;
            for (int i = 0; i < n && count < maxRows; i++)
            {
                if (i >= 11) break;
                var st = _ppBuf[i];
                if (!st.SubbedOff || (st.Red && st.Off <= 0)) { _ppOrder[count] = i;   /* Fable N-1: a sent-off man keeps his row (red card shows) */ _ppPosMask[i] = st.PosMask; count++; _ppUsed[i] = true; continue; }
                int off = st.Off > 0 ? st.Off : st.Mt, pick = -1;
                for (int j = 11; j < n; j++)
                {
                    if (_ppUsed[j] || _ppBuf[j].SubbedOff) continue;
                    int on = _ppBuf[j].On > 0 ? _ppBuf[j].On : _ppBuf[j].Mt;
                    if (off > 0 && on == off) { if (pick < 0) pick = j; if (st.PosMask > 0 && _ppBuf[j].PosMask == st.PosMask) { pick = j; break; } }   // Fable N-2: two changes in one minute → same position first
                }
                if (pick < 0) continue;   // sent off / not matched yet: the row goes (the sub is listed below)
                _ppUsed[pick] = true; _ppOrder[count] = pick; _ppPosMask[pick] = _ppBuf[pick].PosMask > 0 ? _ppBuf[pick].PosMask : st.PosMask; count++;
            }
            for (int j = 11; j < n && count < maxRows; j++)
                if (!_ppUsed[j] && !_ppBuf[j].SubbedOff) { _ppUsed[j] = true; _ppOrder[count] = j; _ppPosMask[j] = _ppBuf[j].PosMask; count++; }
        }

        private static string PpName(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return "";
            name = name.Trim();
            if (name.Length <= 12) return name;   // pp-name-v2 (PC be322ae9: 'Kristoffer Lu..' cut) → 'K. Lund' style from 13 letters
            int sp = name.IndexOf(' ');
            if (sp > 0 && sp < name.Length - 1)
            {
                string shortName = name.Substring(0, 1) + ". " + name.Substring(sp + 1).Trim();
                if (shortName.Length <= 18) return shortName;
                int last = name.LastIndexOf(' ');
                string surname = name.Substring(last + 1);
                if (surname.Length <= 18) return surname;
            }
            return name.Length <= 18 ? name : name.Substring(0, 17) + "…";
        }
        private VisualElement BuildPpIconChip(InFmLook look, bool isGoal, Color edge, out Label cnt)
        {
            var chip = new VisualElement { pickingMode = PickingMode.Ignore };
            chip.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            chip.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            chip.style.alignItems = new StyleEnum<Align>(Align.Center);
            chip.style.height = new StyleLength(18f);
            chip.style.marginLeft = new StyleLength(3f);
            chip.style.flexShrink = new StyleFloat(0f);
            Color tint = isGoal ? look.Accent : edge;
            chip.style.backgroundColor = new StyleColor(new Color(tint.r, tint.g, tint.b, look.Light ? 0.18f : 0.22f));
            chip.style.borderTopWidth = chip.style.borderBottomWidth = chip.style.borderLeftWidth = chip.style.borderRightWidth = new StyleFloat(1f);
            chip.style.borderTopColor = chip.style.borderBottomColor = chip.style.borderLeftColor = chip.style.borderRightColor =
                new StyleColor(new Color(tint.r, tint.g, tint.b, 0.52f));
            Round(chip, 4f); Pad(chip, 4f, 0f);

            var ico = new VisualElement { pickingMode = PickingMode.Ignore };
            ico.style.width = new StyleLength(14f); ico.style.height = new StyleLength(isGoal ? 14f : 12f);
            ico.style.flexShrink = new StyleFloat(0f);
            Color bootCol = look.Light ? look.Text : new Color(0.95f, 0.97f, 1f, 1f);
            if (_ppChipsOk && !Try(() =>
            {
                var cb = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(
                    new Action<MeshGenerationContext>(ctx => { if (isGoal) PaintPpBall(ctx); else PaintPpBoot(ctx, bootCol); }));
                ico.generateVisualContent = cb;
                _ppChipCbs.Add(cb);   // keep the converted delegate alive (was _ppHover, gone with infm-move-v1)
            }))
            {
                NotePpChipFallback("hook unavailable");
            }
            cnt = GoalLabel("", 13.5f, isGoal ? look.Accent : look.Text, bold: true);
            cnt.style.marginLeft = new StyleLength(2f);
            cnt.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            chip.Add(ico); chip.Add(cnt);
            return chip;
        }

        private void StylePpAssistChips(InFmLook look, Color edge)
        {
            var bg = new StyleColor(new Color(edge.r, edge.g, edge.b, look.Light ? 0.18f : 0.22f));
            var bd = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.52f));
            for (int r = 0; r < PpMaxRows; r++)
            {
                if (_ppAstChip[r] == null) continue;
                _ppAstChip[r].style.backgroundColor = bg;
                _ppAstChip[r].style.borderTopColor = _ppAstChip[r].style.borderBottomColor = _ppAstChip[r].style.borderLeftColor = _ppAstChip[r].style.borderRightColor = bd;
            }
        }

        private void BindPpGaChips(int r, int g, int a, InFmLook look)
        {
            // pp-ga-cols-v1: numbers in the 골 / 도움 columns ('-' for none, gold when scored); the old chips are no longer added to the row.
            if (_ppGoalNum[r] != null)
            {
                string gs = g > 0 ? ScoreText(g) : "-", @as = a > 0 ? ScoreText(a) : "-";
                float gBase = _ppBuiltThin ? Mathf.Max(16.5f, 12f / PpPanelScale()) : 15f, gHit = _ppBuiltThin ? Mathf.Max(17.5f, 12f / PpPanelScale()) : 16f;
                if (gs != _ppGoalNumCache[r]) { _ppGoalNum[r].style.color = new StyleColor(g > 0 ? look.Accent : look.Dim); _ppGoalNum[r].style.fontSize = new StyleLength(g > 0 ? gHit : gBase); }
                if (@as != _ppAstNumCache[r]) { _ppAstNum[r].style.color = new StyleColor(a > 0 ? look.Text : look.Dim); _ppAstNum[r].style.fontSize = new StyleLength(a > 0 ? gHit : gBase); }
                SetPpText(_ppGoalNum[r], ref _ppGoalNumCache[r], gs);
                SetPpText(_ppAstNum[r], ref _ppAstNumCache[r], @as);
                return;
            }
            if (!_ppChipsOk)
            {
                if (_ppGoalChip[r].style.display != DisplayStyle.None) _ppGoalChip[r].style.display = DisplayStyle.None;
                if (_ppAstChip[r].style.display != DisplayStyle.None) _ppAstChip[r].style.display = DisplayStyle.None;
                string ga = FormatGaBadge(g, a);
                SetPpText(_ppGa[r], ref _ppGaCache[r], ga);
                var want = ga.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
                if (_ppGa[r].style.display != want) _ppGa[r].style.display = new StyleEnum<DisplayStyle>(want);
                return;
            }
            if (_ppGa[r].style.display != DisplayStyle.None) _ppGa[r].style.display = DisplayStyle.None;
            if (g != _ppGoalsCache[r])
            {
                _ppGoalsCache[r] = g;
                _ppGoalChip[r].style.display = new StyleEnum<DisplayStyle>(g > 0 ? DisplayStyle.Flex : DisplayStyle.None);
                if (g > 0)
                {
                    bool hat = g >= 3;
                    float bw = hat ? 1.8f : 1f;
                    Color bc = hat ? new Color(0.99f, 0.80f, 0.22f, 1f) : new Color(look.Accent.r, look.Accent.g, look.Accent.b, 0.52f);
                    _ppGoalChip[r].style.borderTopWidth = _ppGoalChip[r].style.borderBottomWidth = _ppGoalChip[r].style.borderLeftWidth = _ppGoalChip[r].style.borderRightWidth = new StyleFloat(bw);
                    _ppGoalChip[r].style.borderTopColor = _ppGoalChip[r].style.borderBottomColor = _ppGoalChip[r].style.borderLeftColor = _ppGoalChip[r].style.borderRightColor = new StyleColor(bc);
                    _ppGoalCnt[r].style.display = new StyleEnum<DisplayStyle>(g >= 2 ? DisplayStyle.Flex : DisplayStyle.None);
                    if (g >= 2) { _ppGoalCnt[r].text = ScoreText(g); _ppUpdates++; }
                }
            }
            if (a != _ppAssistsCache[r])
            {
                _ppAssistsCache[r] = a;
                _ppAstChip[r].style.display = new StyleEnum<DisplayStyle>(a > 0 ? DisplayStyle.Flex : DisplayStyle.None);
                if (a > 0)
                {
                    _ppAstCnt[r].style.display = new StyleEnum<DisplayStyle>(a >= 2 ? DisplayStyle.Flex : DisplayStyle.None);
                    if (a >= 2) { _ppAstCnt[r].text = ScoreText(a); _ppUpdates++; }
                }
            }
        }

        private void PaintPpBall(MeshGenerationContext ctx)
        {
            try
            {
                var p = ctx.painter2D; if (p == null) { NotePpChipFallback("null painter2D"); return; }
                Vector2 c = new Vector2(7f, 7f);
                p.fillColor = new Color(0.97f, 0.98f, 1f, 1f);
                p.BeginPath(); p.Arc(c, 6.0f, Angle.Degrees(0f), Angle.Degrees(360f)); p.Fill();
                p.strokeColor = new Color(0.10f, 0.12f, 0.16f, 0.90f); p.lineWidth = 1.0f;
                p.BeginPath(); p.Arc(c, 6.0f, Angle.Degrees(0f), Angle.Degrees(360f)); p.Stroke();
                p.fillColor = new Color(0.10f, 0.12f, 0.16f, 1f);
                p.BeginPath();
                for (int i = 0; i < 5; i++)
                {
                    float rad = (-90f + i * 72f) * Mathf.Deg2Rad;
                    Vector2 pt = new Vector2(c.x + Mathf.Cos(rad) * 2.7f, c.y + Mathf.Sin(rad) * 2.7f);
                    if (i == 0) p.MoveTo(pt); else p.LineTo(pt);
                }
                p.ClosePath(); p.Fill();
            }
            catch (Exception e) { NotePpChipFallback(e.Message); }
        }

        private void PaintPpBoot(MeshGenerationContext ctx, Color col)
        {
            try
            {
                var p = ctx.painter2D; if (p == null) { NotePpChipFallback("null painter2D"); return; }
                p.fillColor = col;
                p.BeginPath();
                p.MoveTo(new Vector2(1.5f, 2.0f)); p.LineTo(new Vector2(5.2f, 2.0f)); p.LineTo(new Vector2(6.6f, 5.4f));
                p.LineTo(new Vector2(12.6f, 6.8f)); p.LineTo(new Vector2(12.8f, 9.2f)); p.LineTo(new Vector2(1.5f, 9.2f));
                p.ClosePath(); p.Fill();
                p.strokeColor = col; p.lineWidth = 1.3f;
                p.BeginPath();
                p.MoveTo(new Vector2(3.0f, 9.2f)); p.LineTo(new Vector2(3.0f, 11.0f));
                p.MoveTo(new Vector2(6.8f, 9.2f)); p.LineTo(new Vector2(6.8f, 11.0f));
                p.MoveTo(new Vector2(10.8f, 9.2f)); p.LineTo(new Vector2(10.8f, 11.0f));
                p.Stroke();
            }
            catch (Exception e) { NotePpChipFallback(e.Message); }
        }

        private void NotePpChipFallback(string why)
        {
            _ppChipsOk = false; _ppNextData = DateTime.MinValue;
            if (_ppChipWarned) return;
            _ppChipWarned = true;
            try { Plugin.L.LogWarning("In-FM gachip (lab): Painter2D unavailable, falling back to text badges (" + why + ")."); } catch (Exception) { }
        }

        // jacob 12-14 '골 어시 표현': plain Korean words instead of G/A letters
        private static string FormatGaBadge(int goals, int assists) =>
            goals > 0 && assists > 0 ? ScoreText(goals) + "골 " + ScoreText(assists) + "도움"
            : goals > 0 ? ScoreText(goals) + "골"
            : assists > 0 ? ScoreText(assists) + "도움" : "";

        private static string FormatSubMark(int on, int off, bool subbedOff) =>
            off > 0 ? "↓ " + ScoreText(off) + "′" : subbedOff ? "↓" : on > 0 ? "↑ " + ScoreText(on) + "′" : "";

        private static byte RatingColorTier(float r) =>
            r <= 0f ? (byte)0 : r >= 7.5f ? (byte)4 : r >= 6.8f ? (byte)3 : r >= 6.3f ? (byte)2 : (byte)1;

        private static Color ColorForRatingTier(byte tier, InFmLook look) =>
            tier == 4 ? PpGreen : tier == 3 ? look.Text : tier == 2 ? PpYellow : tier == 1 ? PpOrangeRed : look.Dim;

        // pp-web-v1: solid rating pills like the web board (white number on green / olive / red).
        private static Color RatingPillBg(byte tier) =>
            tier == 4 ? new Color(0.16f, 0.58f, 0.30f, 1f) : tier == 3 ? new Color(0.31f, 0.50f, 0.22f, 1f)
            : tier == 2 ? new Color(0.55f, 0.50f, 0.16f, 1f) : tier == 1 ? new Color(0.80f, 0.22f, 0.20f, 1f) : new Color(0f, 0f, 0f, 0f);

        private static byte CondColorTier(int c) =>
            c <= 0 ? (byte)0 : c >= 85 ? (byte)4 : c >= 70 ? (byte)3 : c >= 55 ? (byte)2 : (byte)1;

        private static Color ColorForCondTier(byte tier, InFmLook look) =>
            tier == 4 ? PpGreen : tier == 3 ? PpLime : tier == 2 ? PpYellow : tier == 1 ? PpOrangeRed : look.Dim;

        private void SetPpVisible(bool on)
        {
            if (_ppBoard == null || _ppVisible == on) return;
            _ppVisible = on;
            if (!on) _mvPp.ClearHot();   // Fable S-2
            _ppBoard.style.display = new StyleEnum<DisplayStyle>(on ? DisplayStyle.Flex : DisplayStyle.None);
        }

        private void SetPpText(Label label, ref string cache, string value)
        {
            value ??= "";
            if (value == cache) return;
            cache = value;
            label.text = NoEmoji(value);
            _ppUpdates++;
        }

        private void HideInFmPp(string why)
        {
            bool had = _ppObject != null; _ppChipCbs.Clear();
            try { if (_ppObject != null) UnityEngine.Object.Destroy(_ppObject); } catch (Exception) { }
            try { if (_ppSettings != null) UnityEngine.Object.Destroy(_ppSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM pp (lab): removed (" + why + ").");
            _mvPp.Detach(); _ppSubsTag = _ppFoldLbl = null; _ppObject = null; _ppSettings = null; _ppBoard = _ppTopBand = _ppMoreRow = _ppColRow = null; _ppHeaderMeta = _ppMoreLbl = _ppMinPill = null; _ppMinCache = null;
            for (int i = 0; i < PpMaxRows; i++)
            {
                _ppRows[i] = _ppCardMark[i] = _ppRatingPill[i] = _ppGoalChip[i] = _ppAstChip[i] = null;
                _ppNo[i] = _ppName[i] = _ppGa[i] = _ppGoalCnt[i] = _ppAstCnt[i] = _ppSub[i] = _ppRating[i] = _ppCond[i] = _ppGoalNum[i] = _ppAstNum[i] = _ppBody[i] = _ppInj[i] = null; _ppFaceBox[i] = _ppFaceImg[i] = null; _ppFaceIni[i] = null;
            }
            _ppVisible = false;
        }

        private void LogInFmPpMinute(DateTime now)
        {
            if (_ppLogAt == DateTime.MinValue) { _ppLogAt = now; return; }
            if ((now - _ppLogAt).TotalSeconds < 60) return;
            if (_ppOn && _ppFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM gachip (lab) last minute: mode {(_ppChipsOk ? "chips" : "text-fallback")}, frames {_ppFrames}, our work avg {_ppTicks * 1e6 / f / _ppFrames:0.0} µs/frame.");
                Plugin.L.LogInfo($"In-FM pp (lab) last minute: frames {_ppFrames}, shown {_ppShownFrames}, text updates {_ppUpdates}, " +
                    $"our work avg {_ppTicks * 1e6 / f / _ppFrames:0.0} µs/frame, worst {_ppTicksMax * 1000.0 / f:0.00} ms, build {(_ppCreateMs < 0 ? "-" : _ppCreateMs.ToString("0.0"))} ms.");
            }
            _ppLogAt = now;
            _ppTicks = _ppTicksMax = _ppFrames = _ppUpdates = _ppShownFrames = 0;
        }
    }
}
