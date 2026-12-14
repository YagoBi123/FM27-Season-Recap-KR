using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Text.RegularExpressions;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview {
    /// <summary>infm-pktrack-v2 (LAB, default OFF): live penalty shoot-out tracker at top-centre with sudden-death expansion and 3 s win/loss handoff.</summary>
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
        private int _pkErrCount, _pkSpoilHN, _pkSpoilAN, _pkSpoilPh, _pkSpoilPa;
        private string _pkMatchKey, _pkErrMatch, _pkDate, _pkHome, _pkAway, _pkHomeCache, _pkAwayCache, _pkScoreCache, _pkSubCache, _pkTagCache;
        private DateTime _pkNextLook = DateTime.MinValue, _pkEndAt = DateTime.MinValue, _pkLogAt = DateTime.MinValue, _pkRetryAt = DateTime.MinValue;
        private int _pkLines, _pkHitCode, _pkLastUiH = -1, _pkLastUiA = -1;
        private (int H, int A, int N, int M) _pkObserved;
        private (int H, int A, int N, int M) _pkLogged;
        private TextElement _pkScoreH, _pkScoreA;
        private DateTime _pkFindAt, _pkAskedAt;
        private readonly Queue<(DateTime At, int H, int A, int N, int M, byte[] Home, byte[] Away)> _pkDelay = new();
        private long _pkTicks, _pkTicksMax, _pkFrames, _pkUpdates, _pkShownFrames;
        private double _pkCreateMs = -1;

        private void TickInFmPk() {
            var now = DateTime.UtcNow;
            if (!_pktrackOn) { if (_pkObject != null) HideInFmPk("off"); return; }
            if (!CanRunInFmPiece("pktrack", now, ref _pkBroken, ref _pkErrMatch, ref _pkErrCount, ref _pkRetryAt)) return;
            long t0 = Stopwatch.GetTimestamp();
            try {
                _pkFrames++;
                var m = LiveMatch.MatchNow;
                if (m == null && (_pkVisible || _pkEnded) && LiveMatch.FullTimeNow is { } ft &&
                    ft.date == _pkDate && ft.home == _pkHome && ft.away == _pkAway) m = ft;
                if (m == null) {
                    if (_pkObject != null) HideInFmPk("no live match");
                    _pkScoreH = _pkScoreA = null;
                    return;
                }
                if (_open || m.replay == "True" || IsHalfTimePeriod(m.period)) { SetPkVisible(false); return; }
                if (_pkDate != m.date || _pkHome != m.home || _pkAway != m.away || _pkMatchKey == null) {
                    _pkDate = m.date; _pkHome = m.home; _pkAway = m.away; _pkMatchKey = m.home + "|" + m.away;
                    _pkEnded = false; _pkEndAt = _pkFindAt = _pkAskedAt = DateTime.MinValue;
                    _pkSpoilHN = _pkSpoilAN = _pkSpoilPh = _pkSpoilPa = _pkLines = _pkHitCode = 0;
                    _pkLastUiH = _pkLastUiA = -1; _pkScoreH = _pkScoreA = null;
                    _pkDelay.Clear(); _pkObserved = _pkLogged = default; _mvPk.Folded = false;
                }
                string mk = _pkMatchKey;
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

        // BuildMatchTick returns the two score fields and period but not MatchScore or incidents.
        // Only explicit PK scores qualify. A bare “2-2” or “12:34” might be the match score or clock.
        private static readonly Regex PkPair = new(
            @"(?:\b(?:PK|PENS?|PSO|PENALTIES)\b|승부차기)\s*[:：]?\s*(\d{1,2})\s*[-–:]\s*(\d{1,2})\b|(?:^|\s)(\d{1,2})\s*[-–:]\s*(\d{1,2})\s*(?:PK|PENS?|PSO|PENALTIES|승부차기)\b",
            RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
        private static bool PkNumbers(string value, out int h, out int a) {
            h = a = -1;
            if (string.IsNullOrEmpty(value) || value.Length > 96) return false;
            if (value.Contains('–')) value = value.Replace('–', '-');
            if (TryParseBracketPk(value, out h, out a) && h is >= 0 and < 100 && a is >= 0 and < 100) return true;
            if (!value.Contains('P') && !value.Contains('p') && !value.Contains("승부", StringComparison.Ordinal)) return false;
            Match hit = PkPair.Match(value);
            int at = hit.Groups[1].Success ? 1 : 3;
            return hit.Success && (h = Whole(hit.Groups[at].Value)) >= 0 && (a = Whole(hit.Groups[at + 1].Value)) >= 0;
        }
        private static int PkSingle(string s) {
            if (s == null || s.Length > 32) return -1;
            int i = s.IndexOf('('), j = s.IndexOf(')');
            return i >= 0 && j > i ? Whole(s.Substring(i + 1, j - i - 1)) : -1;
        }
        private static bool PkLabelReady(TextElement label) {
            if (label == null || label.WasCollected || label.parent == null || !FmLabelShown(label) || label.worldBound.width < 1f) return false;
            for (VisualElement p = label.parent; p != null; p = p.parent) {
                if (p.name == "ScoreBug") return p.parent != null && p.worldBound.width > 1f && p.resolvedStyle.display != DisplayStyle.None;
                if (!FmLabelShown(p)) break;
            }
            return false;
        }
        // A bounded search only during the shootout. Cache the two labels (or one combined label), never their text.
        private void FindPkLabels() {
            VisualElement bug = _fmSbEl ?? _coinFmEl;
            var q = new Queue<VisualElement>();
            if (bug == null || bug.WasCollected || bug.parent == null || bug.name != "ScoreBug") {
                bug = null;
                var docs = UnityEngine.Object.FindObjectsOfType(Il2CppType.Of<UIDocument>());
                for (int i = 0; docs != null && i < docs.Length; i++) {
                    var d = docs[i]?.TryCast<UIDocument>();
                    if (d != null && d.isActiveAndEnabled && d.gameObject?.name == "MainUIDocument" && d.rootVisualElement != null) q.Enqueue(d.rootVisualElement);
                }
                for (int i = 0; q.Count > 0 && i < 400; i++) {
                    var el = q.Dequeue();
                    if (el.name == "ScoreBug") { bug = el; break; }
                    if (FmLabelShown(el)) AddChildren(el);
                }
            }
            if (bug == null) return;
            q.Clear(); q.Enqueue(bug);
            for (int i = 0; q.Count > 0 && i < 200; i++) {
                var el = q.Dequeue();
                if (el != bug && !FmLabelShown(el)) continue;
                AddChildren(el);
                var t = el.TryCast<TextElement>();
                if (!PkLabelReady(t)) continue;
                string text = t.text;
                if (PkNumbers(text, out _, out _)) { _pkScoreH = t; _pkScoreA = null; return; }
                bool bracket = PkSingle(text) >= 0, pk = false, score = false, home = false, away = false;
                for (var p = el; p != null && p != bug; p = p.parent) {
                    string name = p.name ?? "";
                    pk |= name.Contains("Penalt", StringComparison.OrdinalIgnoreCase) || name.Contains("Shootout", StringComparison.OrdinalIgnoreCase);
                    score |= name.Contains("Score", StringComparison.OrdinalIgnoreCase);
                    home |= name.Contains("Home", StringComparison.OrdinalIgnoreCase); away |= name.Contains("Away", StringComparison.OrdinalIgnoreCase);
                }
                if (home == away || (!bracket && (!pk || !score || Whole(text) < 0))) continue;
                if (home) _pkScoreH = t; else _pkScoreA = t;
            }
            if (_pkScoreA == null) _pkScoreH = null;
            void AddChildren(VisualElement e) {
                int n = Math.Min(64, e.hierarchy.childCount);
                for (int k = 0; k < n && q.Count < 400; k++) if (e.hierarchy.ElementAt(k) is { } c) q.Enqueue(c);
            }
        }
        private bool ReadPkLabels(DateTime now, out int h, out int a) {
            h = a = -1;
            try {
                if (_pkScoreH == null && now >= _pkFindAt) { _pkFindAt = now.AddSeconds(4); FindPkLabels(); }
                if (PkLabelReady(_pkScoreH)) {
                    if (_pkScoreA == null && PkNumbers(_pkScoreH.text, out h, out a)) return true;
                    if (PkLabelReady(_pkScoreA)) {
                        static int Side(string v) => v?.Contains('(') == true ? PkSingle(v) : Whole(v);
                        h = Side(_pkScoreH.text); a = Side(_pkScoreA.text);
                        if (h is >= 0 and < 100 && a is >= 0 and < 100) return true;
                    }
                }
            } catch (Exception) { _pkFindAt = now.AddSeconds(10); }
            _pkScoreH = _pkScoreA = null;
            return false;
        }

        private static int PkIncidents(List<LiveMatch.Inc> list, int at, byte[] dst, out int sevens, out bool future) {
            int n = 0; sevens = 0; future = false;
            Array.Clear(dst, 0, dst.Length);
            if (list != null) foreach (var i in list) {
                string type = i?.type?.Trim();
                if (type != "7" && type != "8") continue;
                if (Whole(i.slice) > at) { future = true; continue; }
                if (type == "7") sevens++;
                if (n < dst.Length) dst[n] = type == "7" ? (byte)7 : (byte)8;
                n++;
            }
            return n;
        }
        // Each observation starts again from the real incidents. Only a positive goal gap can add provisional kicks.
        private static int PkProject(byte[] dst, int n, int hit, int goals, int observed) {
            for (int i = 0; i < Math.Min(n, dst.Length); i++) dst[i] = dst[i] == hit ? (byte)2 : (byte)3;
            int end = n + Math.Max(0, goals - observed);
            for (int i = n; i < Math.Min(end, dst.Length); i++) dst[i] = 2;
            return end;
        }
        // Shared with the score bar. UI polling and diagnostics belong to pktrack only.
        private bool TryEvalLiveShootout(LiveMatch.Detail m, byte[] dstH, byte[] dstA,
            out int ph, out int pa, out int hN, out int aN, out bool codesCertain, DateTime now = default) {
            ph = pa = hN = aN = 0; codesCertain = false;
            if (m == null) return false;
            string p = m.period ?? "";
            bool pk = p.Equals("Pen", StringComparison.OrdinalIgnoreCase) || p.Equals("PK", StringComparison.OrdinalIgnoreCase)
                || p.Contains("penalt", StringComparison.OrdinalIgnoreCase) || p.Contains("shoot", StringComparison.OrdinalIgnoreCase)
                || p.Equals("Pens", StringComparison.OrdinalIgnoreCase) || p.Contains("승부", StringComparison.Ordinal);
            bool marked = PkNumbers(p, out int bh, out int ba) || PkNumbers(m.mscore, out bh, out ba);
            if (!pk && !(marked && Whole(m.hs) >= 0 && Whole(m.hs) == Whole(m.@as))
                && !(now != default && _pkVisible && (m.done || IsFullTimePeriod(p)))) return false;
            bool track = now != default, live = !m.done && !IsFullTimePeriod(p);
            string source = marked ? "score" : "inc";
            int sh = PkSingle(m.hs), sa = PkSingle(m.@as);
            if (pk && sh is >= 0 and < 100 && sa is >= 0 and < 100) { bh = sh; ba = sa; marked = true; source = "tick"; }
            bool ui = track && live && ReadPkLabels(now, out sh, out sa);
            if (ui) {
                bh = _pkLastUiH = sh; ba = _pkLastUiA = sa; marked = true; source = "board";
            } else if (track && live && _pkLastUiH >= 0 && (!marked || bh < _pkLastUiH || ba < _pkLastUiA)) {
                bh = _pkLastUiH; ba = _pkLastUiA; marked = true; source = "cached";
            }

            int cs = LiveHub.Slice, ls = LiveHub.LeadCur;
            int at = live ? Math.Min(cs >= 0 ? cs : m.cs ?? int.MaxValue, ls >= 0 ? ls : m.lcs ?? int.MaxValue) : int.MaxValue;
            int nh = PkIncidents(m.hInc, at, dstH, out int h7, out bool hf), na = PkIncidents(m.aInc, at, dstA, out int a7, out bool af);
            int h8 = nh - h7, a8 = na - a7;
            if (!ui && (hf || af || (bh == 0 && ba == 0 && nh + na > 0))) { marked = false; source = "inc"; }
            int hit = track ? _pkHitCode : 0;
            bool eq7 = h7 == bh && a7 == ba, eq8 = h8 == bh && a8 == ba;
            if (marked && (ui || bh + ba > 0) && eq7 != eq8 && (hit == 0 || !live)) hit = eq7 ? 7 : 8;
            if (!live && m.homeWon != m.awayWon && (h7 > a7) != (h8 > a8) && h7 != a7 && h8 != a8)
                hit = (h7 > a7) == m.homeWon ? 7 : 8;
            if (track) _pkHitCode = hit;
            if (hit == 0) hit = 7; // same fallback as the existing scoreboard until FM disambiguates
            int ih = hit == 7 ? h7 : h8, ia = hit == 7 ? a7 : a8;
            ph = marked ? bh : ih; pa = marked ? ba : ia;
            if (!ui && (ih > ph || ia > pa)) { ph = ih; pa = ia; source = "inc"; }
            bool aligned = ih <= ph && ia <= pa;
            hN = aligned ? PkProject(dstH, nh, hit, ph, ih) : 0;
            aN = aligned ? PkProject(dstA, na, hit, pa, ia) : 0;
            codesCertain = aligned && nh + na > 0 && ph == ih && pa == ia && Math.Abs(nh - na) <= 1;
            if (track && _pkLines < 20 && _pkLogged != (ph, pa, nh, na)) {
                _pkLogged = (ph, pa, nh, na); _pkLines++;
                try { Plugin.L.LogInfo($"[pk] kick {Math.Max(nh + na, hN + aN)} {source} {ph}-{pa} inc {nh}/{na} hit {hit} {(codesCertain ? "confirmed" : "pending")}"); } catch (Exception) { }
            }
            return true;
        }

        private void InspectInFmPk(DateTime now, LiveMatch.Detail m) {
            if (LiveMatch.CardNow is { } card) HoldForSpoiler(now, card);
            if (!TryEvalLiveShootout(m, _pkCurH, _pkCurA, out int rawPh, out int rawPa, out int hN, out int aN, out bool codesCertain, now)) {
                if (!_pkEnded) SetPkVisible(false); return;
            }
            string p = m.period ?? "";
            if (!_pkEnded && !m.done && !IsFullTimePeriod(p) && (now - _pkAskedAt).TotalSeconds >= (codesCertain ? 8 : 6)) {
                _pkAskedAt = now; LiveMatch.ReadWanted = true;
            }
            // Each kick gets its own due time. Delayed incident confirmation of the same kick never restarts the timer.
            bool changed = _pkObserved != (rawPh, rawPa, hN, aN);
            bool correction = rawPh < _pkObserved.H || rawPa < _pkObserved.A || hN < _pkObserved.N || aN < _pkObserved.M;
            _pkObserved = (rawPh, rawPa, hN, aN);
            if (_ifDelay <= 0 || _ifDelay > 30) _pkDelay.Clear();
            else if (changed) {
                if (correction) _pkDelay.Clear();
                if (rawPh > _pkSpoilPh || rawPa > _pkSpoilPa || hN > _pkSpoilHN || aN > _pkSpoilAN)
                    _pkDelay.Enqueue((now, rawPh, rawPa, hN, aN, (byte[])_pkCurH.Clone(), (byte[])_pkCurA.Clone()));
            }
            while (_pkDelay.Count > 0 && (now - _pkDelay.Peek().At).TotalSeconds >= _ifDelay) {
                var k = _pkDelay.Dequeue();
                _pkSpoilHN = k.N; _pkSpoilAN = k.M; _pkSpoilPh = k.H; _pkSpoilPa = k.A;
                Array.Copy(k.Home, _pkSpoilH, PkMaxSlots); Array.Copy(k.Away, _pkSpoilA, PkMaxSlots);
            }
            bool hold = _pkDelay.Count > 0;
            if (!hold) {
                _pkSpoilHN = hN; _pkSpoilAN = aN; _pkSpoilPh = rawPh; _pkSpoilPa = rawPa;
                Array.Copy(_pkCurH, _pkSpoilH, PkMaxSlots); Array.Copy(_pkCurA, _pkSpoilA, PkMaxSlots);
            }
            if (!hold && !_pkEnded && (IsFullTimePeriod(p) || m.done || (codesCertain && IsDecisiveShootout(hN, aN, rawPh, rawPa)))) {
                _pkEnded = true; _pkEndAt = now;
            }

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
                bool showSlot = i < slots;
                _pkHomeSlots[i].style.display = _pkAwaySlots[i].style.display = showSlot ? DisplayStyle.Flex : DisplayStyle.None;
                if (!showSlot) continue;
                StylePkSlot(_pkHomeSlots[i], _pkHomeGlyph[i], ref _pkHomeState[i], i < _pkSpoilHN ? _pkSpoilH[i] : (byte)1, hHitCol, look);
                StylePkSlot(_pkAwaySlots[i], _pkAwayGlyph[i], ref _pkAwayState[i], i < _pkSpoilAN ? _pkSpoilA[i] : (byte)1, aHitCol, look);
            }

            string sub;
            if (_pkEnded) {
                int winTone = (m.homeWon != m.awayWon ? m.homeWon : _pkSpoilPh > _pkSpoilPa) == m.mineHome ? 1 : -1;
                bool known = m.homeWon != m.awayWon || _pkSpoilPh != _pkSpoilPa;
                sub = !known ? "승부차기 종료" : winTone >= 0 ? "승부차기 승리" : "승부차기 패배";
                _pkSubLbl.style.color = new StyleColor(!known ? look.Dim : winTone >= 0 ? look.Accent : look.CancelEdge);
            } else {
                sub = _pkSpoilHN + _pkSpoilAN > 0 ? ScoreText(Math.Min(_pkSpoilHN, _pkSpoilAN) + 1) + "번 키커 차례" : "승부차기 진행 중";
                _pkSubLbl.style.color = new StyleColor(look.Dim);
            }
            SetPkText(_pkSubLbl, ref _pkSubCache, sub);
            if (_barObject != null && _barVisible) SetBarVisible(false);
            SetPkVisible(true);
        }

        private static bool IsDecisiveShootout(int hN, int aN, int ph, int pa) =>
            (hN > 0 || aN > 0) && (hN <= 5 && aN <= 5 ? (ph > pa + (5 - aN) || pa > ph + (5 - hN)) : (hN == aN && ph != pa));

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
