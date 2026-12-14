using System;
using System.Collections.Generic;
using System.Diagnostics;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview {
    /// <summary>infm-pktrack-v1 (LAB, default OFF): live penalty shoot-out tracker at top-centre with sudden-death expansion and 3 s win/loss handoff.</summary>
    internal sealed partial class ReportPanel {
        private const float PkMaxW = 468f, PkTopY = 96f;
        private const int PkMaxSlots = 10;
        private const double PkEndHoldSec = 3.0;
        private GameObject _pkObject;
        private PanelSettings _pkSettings;
        private VisualElement _pkHolder, _pkCard, _pkTopBand, _pkBody, _pkWrap;
        private Label _pkHomeClub, _pkAwayClub, _pkScoreLbl, _pkSubLbl, _pkTagLbl;
        private readonly VisualElement[] _pkHomeSlots = new VisualElement[PkMaxSlots], _pkAwaySlots = new VisualElement[PkMaxSlots];
        private readonly Label[] _pkHomeGlyph = new Label[PkMaxSlots], _pkAwayGlyph = new Label[PkMaxSlots];
        private readonly byte[] _pkHomeState = new byte[PkMaxSlots], _pkAwayState = new byte[PkMaxSlots], _pkSpoilH = new byte[PkMaxSlots], _pkSpoilA = new byte[PkMaxSlots];
        private readonly byte[] _pkCurH = new byte[PkMaxSlots], _pkCurA = new byte[PkMaxSlots];
        private bool _pktrackOn, _pkBroken, _pkVisible, _pkEnded, _pkBuiltThin;
        private int _pkErrCount, _pkSpoilHN, _pkSpoilAN, _pkSeenHN, _pkSeenAN, _pkSpoilPh, _pkSpoilPa;
        private string _pkMatchKey, _pkErrMatch, _pkDiagSig, _pkHomeCache, _pkAwayCache, _pkScoreCache, _pkSubCache, _pkTagCache;
        private DateTime _pkNextLook = DateTime.MinValue, _pkEndAt = DateTime.MinValue, _pkSeenKickAt = DateTime.MinValue, _pkLogAt = DateTime.MinValue, _pkRetryAt = DateTime.MinValue;
        private long _pkTicks, _pkTicksMax, _pkFrames, _pkUpdates, _pkShownFrames;
        private double _pkCreateMs = -1;

        private void TickInFmPk() {
            var now = DateTime.UtcNow;
            if (!_pktrackOn) { if (_pkObject != null) HideInFmPk("off"); return; }
            if (!CanRunInFmPiece("pktrack", now, ref _pkBroken, ref _pkErrMatch, ref _pkErrCount, ref _pkRetryAt)) return;
            long t0 = Stopwatch.GetTimestamp();
            try {
                _pkFrames++;
                var m = LiveMatch.MatchNow ?? (_pkEnded ? LiveMatch.FullTimeNow : null);
                if (m == null || m.replay == "True") {
                    if (_pkObject != null) HideInFmPk("no live match");
                    _pkMatchKey = _pkDiagSig = null; _pkEnded = false; return;
                }
                if (_open || IsHalfTimePeriod(m.period)) { SetPkVisible(false); return; }
                string mk = (m.home ?? "") + "|" + (m.away ?? "");
                if (mk != _pkMatchKey) {
                    _pkMatchKey = mk; _pkDiagSig = null; _pkEnded = false; _pkEndAt = _pkSeenKickAt = DateTime.MinValue;
                    _pkSpoilHN = _pkSpoilAN = _pkSeenHN = _pkSeenAN = _pkSpoilPh = _pkSpoilPa = 0; _mvPk.Folded = false;
                }
                if (_mvPk.IsClosed(mk)) { SetPkVisible(false); return; }
                if (!_moveBroken && _pkObject != null) _mvPk.Tick(this, mk, _pkVisible, () => SetPkVisible(false));
                if (_mvPk.IsClosed(mk)) { SetPkVisible(false); return; }
                if (_pkEnded && (now - _pkEndAt).TotalSeconds >= PkEndHoldSec) { SetPkVisible(false); return; }
                if (now >= _pkNextLook) { _pkNextLook = now.AddMilliseconds(250); InspectInFmPk(now, m); }
                if (_pkVisible) _pkShownFrames++;
            } catch (Exception e) {
                OnInFmPieceError("pktrack", e, now, ref _pkBroken, ref _pkErrMatch, ref _pkErrCount, ref _pkRetryAt);
                HideInFmPk("error");
            } finally {
                try
                {
                    long sp = Stopwatch.GetTimestamp() - t0;
                    if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.PkTrack, sp);
                    _pkTicks += sp;
                    if (sp > _pkTicksMax) _pkTicksMax = sp;
                    LogInFmPkMinute(now);
                }
                catch (Exception) { }
            }
        }

        /// <summary>Single shared live penalty shoot-out judgement &amp; score/kick extractor (called by pktrack and the skinned score bar).</summary>
        private static bool TryEvalLiveShootout(LiveMatch.Detail m, byte[] dstH, byte[] dstA,
            out int ph, out int pa, out int hN, out int aN, out bool codesCertain) {
            ph = pa = hN = aN = 0; codesCertain = false;
            if (m == null) return false;
            int h7 = CountIncType(m.hInc, "7"), a7 = CountIncType(m.aInc, "7"), h8 = CountIncType(m.hInc, "8"), a8 = CountIncType(m.aInc, "8");
            bool hasBrk = TryParseBracketPk(m.mscore, out int bh, out int ba) || TryParseBracketPk(m.period, out bh, out ba);
            string p = m.period ?? "";
            bool perPk = p.IndexOf("pen", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("shoot", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("승부", StringComparison.Ordinal) >= 0;
            if (!(perPk || (hasBrk && Whole(m.hs) == Whole(m.@as)))) return false;
            bool pick8 = hasBrk && bh != ba ? (h8 == bh && a8 == ba && (h7 != bh || a7 != ba))
                : m.homeWon ? (h8 > a8 && h7 <= a7) : m.awayWon && (a8 > h8 && a7 <= h7);
            string hitCode = pick8 ? "8" : "7", missCode = pick8 ? "7" : "8";
            codesCertain = (h7 + a7 + h8 + a8) > 0 && (!hasBrk || bh < 0 || (pick8 ? (h8 == bh && a8 == ba) : (h7 == bh && a7 == ba)));
            if (dstH != null) Array.Clear(dstH, 0, dstH.Length);
            if (dstA != null) Array.Clear(dstA, 0, dstA.Length);
            hN = codesCertain && dstH != null ? ExtractPkKicks(m.hInc, hitCode, missCode, dstH) : 0;
            aN = codesCertain && dstA != null ? ExtractPkKicks(m.aInc, hitCode, missCode, dstA) : 0;
            ph = Math.Max(0, hasBrk && bh >= 0 ? bh : (pick8 ? h8 : h7));
            pa = Math.Max(0, hasBrk && ba >= 0 ? ba : (pick8 ? a8 : a7));
            return true;
        }

        private void InspectInFmPk(DateTime now, LiveMatch.Detail m) {
            if (LiveMatch.CardNow is { } card) HoldForSpoiler(now, card);
            if (!TryEvalLiveShootout(m, _pkCurH, _pkCurA, out int rawPh, out int rawPa, out int hN, out int aN, out bool codesCertain)) {
                if (!_pkEnded) SetPkVisible(false); return;
            }
            string p = m.period ?? "", hSeq = FormatPkIncCodes(m.hInc), aSeq = FormatPkIncCodes(m.aInc), dSig = hSeq + "|" + aSeq + "|" + (m.mscore ?? "") + "|" + p;
            if (dSig != _pkDiagSig) { _pkDiagSig = dSig; Plugin.L.LogInfo($"[pk] inc h:{hSeq} a:{aSeq}  score '{m.mscore}' period '{p}'"); }

            if (!_pkEnded && now >= _pkNextAsk) { _pkNextAsk = now.AddSeconds(8); LiveMatch.ReadWanted = true; }
            if (hN != _pkSeenHN || aN != _pkSeenAN) { _pkSeenHN = hN; _pkSeenAN = aN; _pkSeenKickAt = now; }
            bool hold = _ifDelay > 0 && _ifDelay <= 30 && (hN > _pkSpoilHN || aN > _pkSpoilAN || rawPh > _pkSpoilPh || rawPa > _pkSpoilPa) && (now - _pkSeenKickAt).TotalSeconds < _ifDelay;
            if (!hold) {
                _pkSpoilHN = hN; _pkSpoilAN = aN; _pkSpoilPh = rawPh; _pkSpoilPa = rawPa;
                Array.Copy(_pkCurH, _pkSpoilH, PkMaxSlots); Array.Copy(_pkCurA, _pkSpoilA, PkMaxSlots);
            }

            ResolveFtOutcome(m, Whole(m.hs), Whole(m.@as), out int ftTone, out _, out _);
            if (!hold && !_pkEnded && (IsFullTimePeriod(p) || m.done || IsDecisiveShootout(_pkSpoilHN, _pkSpoilAN, _pkSpoilPh, _pkSpoilPa))) { _pkEnded = true; _pkEndAt = now; }
            if (_pkEnded && (now - _pkEndAt).TotalSeconds >= PkEndHoldSec) { SetPkVisible(false); return; }

            if (_pkObject == null || _pkBuiltThin != (_uiThin && !_moveBroken)) { if (_pkObject != null) HideInFmPk("thin switch"); BuildInFmPk(); }
            var look = _igLook; Color edge = look.ResolveClubEdge(TryGetOurClubColor()), opp = look.OpponentEdge;
            _pkCard.style.borderLeftColor = new StyleColor(edge);
            _pkTopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.42f));

            SetPkText(_pkHomeClub, ref _pkHomeCache, ShortClub(m.home));
            SetPkText(_pkAwayClub, ref _pkAwayCache, ShortClub(m.away));
            SetPkText(_pkScoreLbl, ref _pkScoreCache, ScoreText(Math.Max(0, _pkSpoilPh)) + " - " + ScoreText(Math.Max(0, _pkSpoilPa)));

            int slots = Math.Min(PkMaxSlots, Math.Max(5, Math.Max(_pkSpoilHN, _pkSpoilAN) + (!_pkEnded && _pkSpoilHN == _pkSpoilAN && _pkSpoilHN >= 5 ? 1 : 0)));
            SetPkText(_pkTagLbl, ref _pkTagCache, slots > 5 ? "승부차기 · 서든데스 " + ScoreText(slots) + "번째" : "승부차기");

            Color hHitCol = m.mineHome ? edge : opp, aHitCol = m.mineHome ? opp : edge;
            for (int i = 0; i < PkMaxSlots; i++) {
                bool showSlot = codesCertain && i < slots;
                _pkHomeSlots[i].style.display = _pkAwaySlots[i].style.display = showSlot ? DisplayStyle.Flex : DisplayStyle.None;
                if (!showSlot) continue;
                StylePkSlot(_pkHomeSlots[i], _pkHomeGlyph[i], ref _pkHomeState[i], i < _pkSpoilHN ? _pkSpoilH[i] : (byte)1, hHitCol, look);
                StylePkSlot(_pkAwaySlots[i], _pkAwayGlyph[i], ref _pkAwayState[i], i < _pkSpoilAN ? _pkSpoilA[i] : (byte)1, aHitCol, look);
            }

            string sub;
            if (_pkEnded) {
                int winTone = ftTone != 0 ? ftTone : ((m.mineHome ? _pkSpoilPh > _pkSpoilPa : _pkSpoilPa > _pkSpoilPh) ? 1 : -1);
                sub = winTone >= 0 ? "승부차기 승리" : "승부차기 패배";
                _pkSubLbl.style.color = new StyleColor(winTone >= 0 ? look.Accent : look.CancelEdge);
            } else {
                string nextWho = "";
                sub = nextWho.Length > 0 ? "다음 키커 · " + nextWho : (codesCertain ? ScoreText(Math.Min(slots, Math.Max(_pkSpoilHN, _pkSpoilAN) + 1)) + "번 키커 차례" : "승부차기 진행 중");
                _pkSubLbl.style.color = new StyleColor(look.Dim);
            }
            SetPkText(_pkSubLbl, ref _pkSubCache, sub);
            if (_barObject != null && _barVisible) SetBarVisible(false);
            SetPkVisible(true);
        }

        private DateTime _pkNextAsk = DateTime.MinValue;
        private static bool IsDecisiveShootout(int hN, int aN, int ph, int pa) =>
            (hN > 0 || aN > 0) && (hN <= 5 && aN <= 5 ? (ph > pa + (5 - aN) || pa > ph + (5 - hN)) : (hN == aN && ph != pa));

        private static int ExtractPkKicks(List<LiveMatch.Inc> list, string hit, string miss, byte[] dst) {
            int n = 0; if (list == null) return 0;
            for (int i = 0; i < list.Count && n < dst.Length; i++) {
                string t = list[i]?.type?.Trim();
                if (t == hit) dst[n++] = 2; else if (t == miss) dst[n++] = 3;
            }
            return n;
        }

        private static string PickNextKicker(LiveMatch.Detail m, bool homeTurn) {
            var men = homeTurn ? m.hMen : m.aMen; var incs = homeTurn ? m.hInc : m.aInc;
            if (men == null || men.Count == 0 || incs == null) return "";
            var kicked = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            for (int i = 0; i < incs.Count; i++) {
                string t = incs[i]?.type?.Trim();
                if ((t == "7" || t == "8") && !string.IsNullOrWhiteSpace(incs[i].p)) kicked.Add(incs[i].p.Trim());
            }
            if (kicked.Count == 0) return "";
            LiveMatch.Man best = null; double bestSc = -1;
            for (int i = 1; i < men.Count; i++) {
                var p = men[i];
                if (p == null || string.IsNullOrWhiteSpace(p.name) || p.off != null || p.gone == true || p.red || kicked.Contains(p.name.Trim())) continue;
                double sc = (p.goals ?? 0) * 2.0 + (p.rating ?? 6.5) + i * 0.15;
                if (sc > bestSc) { bestSc = sc; best = p; }
            }
            return best != null ? PpName(best.name) : "";
        }

        private static string FormatPkIncCodes(List<LiveMatch.Inc> list) {
            if (list == null || list.Count == 0) return "-";
            var parts = new List<string>(8);
            for (int i = 0; i < list.Count; i++) { string t = list[i]?.type?.Trim(); if (t == "7" || t == "8") parts.Add(t); }
            return parts.Count > 0 ? string.Join(",", parts) : "-";
        }

        private void StylePkSlot(VisualElement dot, Label glyph, ref byte prev, byte state, Color hitCol, InFmLook look) {
            if (prev == state) return;
            prev = state; _pkUpdates++;
            if (state == 2) {
                dot.style.backgroundColor = dot.style.borderTopColor = dot.style.borderBottomColor = dot.style.borderLeftColor = dot.style.borderRightColor = new StyleColor(hitCol);
                glyph.text = "●"; glyph.style.color = new StyleColor(RelLum(hitCol) > 0.42f ? new Color(0.06f, 0.08f, 0.12f, 1f) : Color.white);
            } else if (state == 3) {
                var red = look.CancelEdge;
                dot.style.backgroundColor = new StyleColor(new Color(red.r, red.g, red.b, 0.24f));
                dot.style.borderTopColor = dot.style.borderBottomColor = dot.style.borderLeftColor = dot.style.borderRightColor = new StyleColor(red);
                glyph.text = "×"; glyph.style.color = new StyleColor(red);
            } else {
                dot.style.backgroundColor = new StyleColor(look.CloseBg);
                dot.style.borderTopColor = dot.style.borderBottomColor = dot.style.borderLeftColor = dot.style.borderRightColor = new StyleColor(look.Divider);
                glyph.text = "○"; glyph.style.color = new StyleColor(look.Dim);
            }
        }

        private void BuildInFmPk() {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFmPk", 2.15f, out var own);
            _pkObject = host; _pkSettings = own; root.pickingMode = PickingMode.Ignore;
            var look = _igLook; var edge = look.ResolveClubEdge(TryGetOurClubColor());

            _pkHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _pkHolder.style.position = Position.Absolute; _pkHolder.style.left = _pkHolder.style.right = new StyleLength(0f);
            _pkHolder.style.top = new StyleLength(PkTopY); _pkHolder.style.alignItems = new StyleEnum<Align>(Align.Center);

            bool thin = _pkBuiltThin = _uiThin && !_moveBroken;
            float minFs = 12f / PpPanelScale(), tagFs = Mathf.Max(15f, minFs), bodyFs = Mathf.Max(17f, minFs), scoreFs = Mathf.Max(23.5f, minFs + 4f);
            float minW = Mathf.Max(392f, minFs * 25.5f), maxW = Mathf.Max(PkMaxW, minFs * 30.5f);
            _pkCard = new VisualElement { pickingMode = PickingMode.Ignore };
            _pkCard.style.display = DisplayStyle.None; _pkCard.style.maxWidth = new StyleLength(maxW); _pkCard.style.minWidth = new StyleLength(minW);
            _pkCard.style.backgroundColor = new StyleColor(look.Bg);
            _pkCard.style.borderTopWidth = _pkCard.style.borderRightWidth = _pkCard.style.borderBottomWidth = new StyleFloat(1f);
            _pkCard.style.borderTopColor = _pkCard.style.borderRightColor = _pkCard.style.borderBottomColor = new StyleColor(look.Border);
            _pkCard.style.borderLeftWidth = new StyleFloat(_weblookOn ? 4f : 5f); _pkCard.style.borderLeftColor = new StyleColor(edge);
            if (_clip) _pkCard.style.overflow = _hidden;
            Round(_pkCard, _weblookOn ? 3f : 7f); Pad(_pkCard, 12f, thin ? 7f : 7f);

            _pkTopBand = new VisualElement { pickingMode = PickingMode.Ignore }; _pkTopBand.style.position = Position.Absolute;
            _pkTopBand.style.left = _pkTopBand.style.right = _pkTopBand.style.top = new StyleLength(0f); _pkTopBand.style.height = new StyleLength(2f);
            _pkTopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.42f));
            if (_weblookOn || thin) _pkTopBand.style.display = DisplayStyle.None;
            _pkCard.Add(_pkTopBand);

            _pkWrap = MakeFtCol();
            _pkBody = MakeFtRow();
            var rowsCol = new VisualElement { pickingMode = PickingMode.Ignore }; rowsCol.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column); rowsCol.style.flexGrow = new StyleFloat(1f);
            if (thin)
            {
                var bar = _mvPk.BuildHandleBar(this, _pkHolder, _pkCard, look, "승부차기", false, CentreX(maxW), PkTopY, maxW,
                    f => _pkWrap.style.display = f ? DisplayStyle.None : DisplayStyle.Flex);
                if (bar.childCount > 0 && bar.ElementAt(0) is Label fl) fl.style.fontSize = new StyleLength(tagFs);
                _pkCard.Add(bar);
                var thinHead = MakeFtRow();
                thinHead.style.minHeight = new StyleLength(Mathf.Max(20f, ThinBtnClearHeight() - 6f));
                thinHead.style.paddingRight = new StyleLength(ThinBtnClearRight());
                thinHead.style.marginBottom = new StyleLength(3f);
                _pkTagLbl = GoalLabel("승부차기", tagFs, look.Dim, bold: true); _pkTagLbl.style.flexGrow = new StyleFloat(1f);
                thinHead.Add(_pkTagLbl);
                _pkWrap.Add(thinHead);
            }
            else
            {
                var head = MakeFtRow();
                _pkTagLbl = GoalLabel("승부차기", tagFs, look.Accent, bold: true); _pkTagLbl.style.flexGrow = new StyleFloat(1f);
                head.Add(_pkTagLbl);
                _pkBody.style.marginTop = new StyleLength(4f);
                if (!_moveBroken) _mvPk.AttachHeader(this, head, _pkHolder, _pkCard, look, false, CentreX(maxW), PkTopY, maxW,
                    f => _pkWrap.style.display = f ? DisplayStyle.None : DisplayStyle.Flex);
                _pkCard.Add(head);
            }

            rowsCol.Add(BuildPkTeamRow(look, out _pkHomeClub, _pkHomeSlots, _pkHomeGlyph, 0f, bodyFs, tagFs, minFs));
            rowsCol.Add(BuildPkTeamRow(look, out _pkAwayClub, _pkAwaySlots, _pkAwayGlyph, 5f, bodyFs, tagFs, minFs));

            var rightCol = new VisualElement { pickingMode = PickingMode.Ignore }; rightCol.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            rightCol.style.marginLeft = new StyleLength(10f); rightCol.style.paddingLeft = new StyleLength(10f);
            rightCol.style.borderLeftWidth = new StyleFloat(1f); rightCol.style.borderLeftColor = new StyleColor(look.Divider);
            rightCol.style.alignItems = new StyleEnum<Align>(Align.Center);
            _pkScoreLbl = GoalLabel("0 - 0", scoreFs, look.Accent, bold: true);
            _pkSubLbl = GoalLabel("", tagFs, look.Dim, bold: true); _pkSubLbl.style.marginTop = new StyleLength(2f);
            rightCol.Add(_pkScoreLbl); rightCol.Add(_pkSubLbl);

            _pkBody.Add(rowsCol); _pkBody.Add(rightCol);
            _pkWrap.Add(_pkBody); _pkCard.Add(_pkWrap); _pkHolder.Add(_pkCard); root.Add(_pkHolder);
            Array.Clear(_pkHomeState, 0, PkMaxSlots); Array.Clear(_pkAwayState, 0, PkMaxSlots);
            _pkHomeCache = _pkAwayCache = _pkScoreCache = _pkSubCache = _pkTagCache = null; _pkVisible = false;
            _pkCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM pktrack (lab): built inside FM in {_pkCreateMs:0.0} ms, {how}.");
        }

        private VisualElement BuildPkTeamRow(InFmLook look, out Label clubLbl, VisualElement[] slots, Label[] glyphs, float mt, float clubFs, float glFs, float minFs) {
            var r = MakeFtRow(); if (mt > 0f) r.style.marginTop = new StyleLength(mt);
            clubLbl = GoalLabel("", clubFs, look.Text, bold: true); clubLbl.style.width = new StyleLength(Mathf.Max(98f, minFs * 6.4f)); r.Add(clubLbl);
            float dotSz = Mathf.Max(21f, minFs + 4f);
            for (int i = 0; i < PkMaxSlots; i++) {
                var c = slots[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                c.style.width = c.style.height = new StyleLength(dotSz); c.style.marginRight = new StyleLength(3.5f);
                c.style.alignItems = new StyleEnum<Align>(Align.Center); Try(() => c.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                c.style.borderTopWidth = c.style.borderBottomWidth = c.style.borderLeftWidth = c.style.borderRightWidth = new StyleFloat(1.5f);
                Round(c, dotSz * 0.5f); var g = glyphs[i] = GoalLabel("○", glFs, look.Dim, bold: true); c.Add(g); r.Add(c);
            }
            return r;
        }

        private void SetPkVisible(bool on) {
            if (_pkCard == null || _pkVisible == on) return;
            _pkVisible = on; if (!on) _mvPk.ClearHot();
            _pkCard.style.display = on ? DisplayStyle.Flex : DisplayStyle.None;
        }

        private void SetPkText(Label lbl, ref string cache, string val) {
            val ??= ""; if (val == cache || lbl == null) return;
            cache = val; lbl.text = NoEmoji(val); _pkUpdates++;
        }

        private void HideInFmPk(string why) {
            bool had = _pkObject != null;
            try { if (_pkObject != null) UnityEngine.Object.Destroy(_pkObject); } catch (Exception) { }
            try { if (_pkSettings != null) UnityEngine.Object.Destroy(_pkSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM pktrack (lab): removed (" + why + ").");
            _mvPk.Detach(); _pkObject = null; _pkSettings = null; _pkHolder = _pkCard = _pkTopBand = _pkBody = _pkWrap = null;
            _pkHomeClub = _pkAwayClub = _pkScoreLbl = _pkSubLbl = _pkTagLbl = null;
            for (int i = 0; i < PkMaxSlots; i++) { _pkHomeSlots[i] = _pkAwaySlots[i] = null; _pkHomeGlyph[i] = _pkAwayGlyph[i] = null; _pkHomeState[i] = _pkAwayState[i] = 0; }
            _pkVisible = false;
        }

        private void LogInFmPkMinute(DateTime now) {
            if (_pkLogAt == DateTime.MinValue) { _pkLogAt = now; return; }
            if ((now - _pkLogAt).TotalSeconds < 60) return;
            if (_pktrackOn && _pkFrames > 0) {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM pktrack (lab) last minute: frames {_pkFrames}, shown {_pkShownFrames}, text updates {_pkUpdates}, our work avg {_pkTicks * 1e6 / f / _pkFrames:0.0} µs/frame, worst {_pkTicksMax * 1000.0 / f:0.00} ms, build {(_pkCreateMs < 0 ? "-" : _pkCreateMs.ToString("0.0"))} ms.");
            }
            _pkLogAt = now; _pkTicks = _pkTicksMax = _pkFrames = _pkUpdates = _pkShownFrames = 0;
        }
    }
}
