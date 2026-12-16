using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Text.RegularExpressions;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview {
    /// <summary>infm-pktrack-v3 / pkdots-v1 (GEMINI-65, LAB, default OFF): 220×56 @1080p broadcast dot tracker beside FM's board at top-centre, sudden-death pair expansion (max 10 then scroll), 4 s post-shootout hold.</summary>
    internal sealed partial class ReportPanel {
        private const float PkBaseW1080 = 220f, PkBaseH1080 = 56f, PkTopY1080 = 14f, PkExtraColW1080 = 15.5f;
        private const int PkMaxSlots = 10, PkBufSlots = 32;
        private const double PkEndHoldSec = 4.0;

        private GameObject _pkObject;
        private PanelSettings _pkSettings;
        private VisualElement _pkHolder, _pkCard, _pkWrap, _pkRowsCol;
        private Label _pkHomeClub, _pkAwayClub, _pkHomeScoreLbl, _pkAwayScoreLbl, _pkTagLbl;
        private readonly VisualElement[] _pkHomeSlots = new VisualElement[PkMaxSlots], _pkAwaySlots = new VisualElement[PkMaxSlots];
        private readonly byte[] _pkHomeState = new byte[PkMaxSlots], _pkAwayState = new byte[PkMaxSlots];
        private readonly byte[] _pkSpoilH = new byte[PkBufSlots], _pkSpoilA = new byte[PkBufSlots];
        private readonly byte[] _pkCurH = new byte[PkBufSlots], _pkCurA = new byte[PkBufSlots];
        private Texture2D _pkTexScored, _pkTexMissed, _pkTexPending;
        private bool _pkTexLight;
        private bool _pktrackOn, _pkBroken, _pkVisible, _pkEnded, _pkBuiltThin, _pkBuilt720;
        private int _pkErrCount, _pkSpoilHN, _pkSpoilAN, _pkSpoilPh, _pkSpoilPa, _pkAppliedCols = -1;
        private string _pkMatchKey, _pkErrMatch, _pkDate, _pkHome, _pkAway, _pkHomeCache, _pkAwayCache, _pkHomeScCache, _pkAwayScCache, _pkTagCache;
        private DateTime _pkNextLook = DateTime.MinValue, _pkEndAt = DateTime.MinValue, _pkLogAt = DateTime.MinValue, _pkRetryAt = DateTime.MinValue;
        private int _pkLines, _pkHitCode, _pkLastUiH = -1, _pkLastUiA = -1;
        private (int H, int A, int N, int M) _pkObserved;
        private (int H, int A, int N, int M) _pkLogged;
        private TextElement _pkScoreH, _pkScoreA;
        private int _pkDiagLogs;
        private LiveMatch.Detail _pkLastDet; private DateTime _pkLastDetAt;   // pk-board-v2: label dump when FM's shootout score is not found (≤3 per match)
        private DateTime _pkFindAt, _pkAskedAt;
        private readonly Queue<(DateTime At, int H, int A, int N, int M, byte[] Home, byte[] Away)> _pkDelay = new();
        private IEnumerator<(string Piece, string Op)> _pkSteps;
        private Action _pkBuildAction;
        private long _pkTicks, _pkTicksMax, _pkFrames, _pkUpdates, _pkShownFrames;
        private double _pkCreateMs = -1;

        private void TickInFmPk() {
            var now = DateTime.UtcNow;
            if (!_pktrackOn) { if (_pkObject != null || _pkSteps != null) HideInFmPk("off"); return; }
            if (!CanRunInFmPiece("pktrack", now, ref _pkBroken, ref _pkErrMatch, ref _pkErrCount, ref _pkRetryAt)) return;
            long t0 = Stopwatch.GetTimestamp();
            try {
                _pkFrames++;
                var m = LiveMatch.MatchNow;
                if (m == null && (_pkVisible || _pkEnded) && LiveMatch.FullTimeNow is { } ft &&
                    ft.date == _pkDate && ft.home == _pkHome && ft.away == _pkAway) m = ft;
                if (m == null) {
                    if (_pkObject != null || _pkSteps != null) HideInFmPk("no live match");
                    _pkScoreH = _pkScoreA = null;
                    return;
                }
                if (_open || m.replay == "True" || IsHalfTimePeriod(m.period)) { SetPkVisible(false); return; }
                if (_pkDate != m.date || _pkHome != m.home || _pkAway != m.away || _pkMatchKey != OverlayMatchKey) {
                    _pkDate = m.date; _pkHome = m.home; _pkAway = m.away; _pkMatchKey = OverlayMatchKey;
                    _pkEnded = false; _pkEndAt = _pkFindAt = _pkAskedAt = DateTime.MinValue;
                    _pkSpoilHN = _pkSpoilAN = _pkSpoilPh = _pkSpoilPa = _pkLines = _pkHitCode = 0;
                    _pkLastUiH = _pkLastUiA = -1; _pkScoreH = _pkScoreA = null; _pkDiagLogs = 0;
                    _pkDelay.Clear(); _pkObserved = _pkLogged = default; _mvPk.Folded = false;
                }

                bool wantThin = _uiThin && !_moveBroken;
                bool want720 = PpPanelScale() < 0.74f;
                if (_pkObject != null && (_pkBuiltThin != wantThin || _pkBuilt720 != want720))
                    HideInFmPk("thin/scale switch");
                if (_pkObject == null || _pkSteps != null) {
                    EnqueueBuild("pktrack", _pkBuildAction ??= BuildInFmPkQueued, true);
                    return;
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
        // Only explicit PK scores qualify. A bare "2-2" or "12:34" might be the match score or clock.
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
            // pk-board-v2 (jacob kc86 '승부차기가 하나 느린거같아': every kick came from the incident read, never FM's board):
            // bracket labels '(n)' are also paired by screen x when their parents carry no Home/Away names; ≤3 label dumps per match
            TextElement bx1 = null, bx2 = null; int bxN = 0;
            var diag = _pkDiagLogs < 3 ? new System.Text.StringBuilder() : null; int diagN = 0;
            for (int i = 0; q.Count > 0 && i < 200; i++) {
                var el = q.Dequeue();
                if (el != bug && !FmLabelShown(el)) continue;
                AddChildren(el);
                var t = el.TryCast<TextElement>();
                if (!PkLabelReady(t)) continue;
                string text = t.text;
                if (diag != null && diagN < 24 && !string.IsNullOrWhiteSpace(text)) { diagN++; diag.Append(" '").Append(el.name ?? "").Append("'=").Append(text.Length > 16 ? text.Substring(0, 16) : text); }
                if (PkSingle(text) >= 0 && text.Trim().Length <= 6) { bxN++; if (bx1 == null) bx1 = t; else if (bx2 == null) bx2 = t; }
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
            if (_pkScoreH == null && bxN == 2 && bx1 != null && bx2 != null) {
                bool flip = bx2.worldBound.x < bx1.worldBound.x;
                _pkScoreH = flip ? bx2 : bx1; _pkScoreA = flip ? bx1 : bx2;
            }
            if (diag != null) {
                _pkDiagLogs++;
                try { Plugin.L.LogInfo("[pk] board " + (_pkScoreH != null ? "found" : "miss") + " (" + (_pkScoreA == null ? "one label" : "two labels") + ", brackets " + bxN + "):" + diag); } catch (Exception) { }
            }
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
            if (hit == 0) hit = 7;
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

        private static string ShortPkClub(string club) {
            if (string.IsNullOrWhiteSpace(club)) return "?";
            string s = club.Trim();
            int sp = s.IndexOf(' ');
            if (sp >= 2) {
                string tail = s.Substring(sp + 1).Trim();
                if (tail.Equals("유나이티드", StringComparison.Ordinal) || tail.Equals("시티", StringComparison.Ordinal)
                    || tail.Equals("타운", StringComparison.Ordinal) || tail.Equals("알비온", StringComparison.Ordinal)
                    || tail.Equals("원더러스", StringComparison.Ordinal) || tail.Equals("로버스", StringComparison.Ordinal)
                    || tail.Equals("FC", StringComparison.OrdinalIgnoreCase) || tail.Equals("AFC", StringComparison.OrdinalIgnoreCase))
                    s = s.Substring(0, sp);
            }
            return s.Length <= 6 ? s : s.Substring(0, 5) + "…";
        }

        private void InspectInFmPk(DateTime now, LiveMatch.Detail m) {
            if (LiveMatch.CardNow is { } card) HoldForSpoiler(now, card);
            if (!TryEvalLiveShootout(m, _pkCurH, _pkCurA, out int rawPh, out int rawPa, out int hN, out int aN, out bool codesCertain, now)) {
                if (!_pkEnded) SetPkVisible(false); return;
            }
            string p = m.period ?? "";
            // pk-fast-v2: without FM's board label the dots wait for a match read → ask every 2.5 s during the shootout (was 6–8 s = one kick late)
            // Fable P-1: a full read takes ~5 s → off-board, ask again only 1.5 s after the last read landed (new Detail), never back to back
            bool onBoard = _pkScoreH != null;
            if (!ReferenceEquals(m, _pkLastDet)) { _pkLastDet = m; _pkLastDetAt = now; }
            bool askOk = onBoard ? (now - _pkAskedAt).TotalSeconds >= (codesCertain ? 8 : 6)
                : (_pkLastDetAt >= _pkAskedAt && (now - _pkLastDetAt).TotalSeconds >= 1.5) || (now - _pkAskedAt).TotalSeconds >= 10;
            if (!_pkEnded && !m.done && !IsFullTimePeriod(p) && askOk) {
                _pkAskedAt = now; LiveMatch.ReadWanted = true;
            }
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
                Array.Copy(k.Home, _pkSpoilH, PkBufSlots); Array.Copy(k.Away, _pkSpoilA, PkBufSlots);
            }
            bool hold = _pkDelay.Count > 0;
            if (!hold) {
                _pkSpoilHN = hN; _pkSpoilAN = aN; _pkSpoilPh = rawPh; _pkSpoilPa = rawPa;
                Array.Copy(_pkCurH, _pkSpoilH, PkBufSlots); Array.Copy(_pkCurA, _pkSpoilA, PkBufSlots);
            }
            if (!hold && !_pkEnded && (IsFullTimePeriod(p) || m.done || (codesCertain && IsDecisiveShootout(hN, aN, rawPh, rawPa)))) {
                _pkEnded = true; _pkEndAt = now;
            }

            if (_pkEnded && (now - _pkEndAt).TotalSeconds >= PkEndHoldSec) { SetPkVisible(false); return; }
            if (_pkCard == null) return;

            var look = _igLook.Id == "muk" ? Set51.Standard : _igLook;
            if (_pkTexScored == null || _pkTexLight != look.Light) BakePkDotTextures(look.Light);

            SetPkText(_pkHomeClub, ref _pkHomeCache, ShortPkClub(m.home));
            SetPkText(_pkAwayClub, ref _pkAwayCache, ShortPkClub(m.away));
            SetPkText(_pkHomeScoreLbl, ref _pkHomeScCache, ScoreText(Math.Max(0, _pkSpoilPh)));
            SetPkText(_pkAwayScoreLbl, ref _pkAwayScCache, ScoreText(Math.Max(0, _pkSpoilPa)));

            // Sudden death adds dots in pairs (Home + Away), max 10 shown then window-scrolls to keep latest rounds in view.
            int rounds = Math.Max(5, Math.Max(_pkSpoilHN, _pkSpoilAN) + (!_pkEnded && _pkSpoilHN == _pkSpoilAN && _pkSpoilHN >= 5 ? 1 : 0));
            int shownCols = Math.Min(PkMaxSlots, rounds);
            int startIdx = Math.Max(0, rounds - PkMaxSlots);

            if (shownCols != _pkAppliedCols) {
                _pkAppliedCols = shownCols;
                float minFs = 11.2f / PpPanelScale();
                float w1080 = PkBaseW1080 + (shownCols - 5) * PkExtraColW1080;
                float cardW = (_pkBuilt720 ? Mathf.Max(PpPx(w1080), minFs * (18.8f + (shownCols - 5) * 1.35f)) : PpPx(w1080)) * InFmCfg.ScaleFactor("pktrack");
                _pkCard.style.width = _pkCard.style.minWidth = _pkCard.style.maxWidth = new StyleLength(cardW);
            }

            string headTxt;
            Color headCol = look.Accent;
            if (_pkEnded) {
                bool known = m.homeWon != m.awayWon || _pkSpoilPh != _pkSpoilPa;
                bool ourWin = (m.homeWon != m.awayWon ? m.homeWon : _pkSpoilPh > _pkSpoilPa) == m.mineHome;
                headTxt = !known ? "승부차기 · 종료" : ourWin ? "승부차기 · 승리" : "승부차기 · 패배";
                headCol = !known ? look.Dim : ourWin ? look.Accent : look.CancelEdge;
            } else {
                int kickerRound = Math.Min(_pkSpoilHN, _pkSpoilAN) + 1;
                headTxt = "승부차기 · " + ScoreText(kickerRound) + "번째 키커";
            }
            if (_pkTagLbl != null) _pkTagLbl.style.color = new StyleColor(headCol);
            SetPkText(_pkTagLbl, ref _pkTagCache, headTxt);

            for (int i = 0; i < PkMaxSlots; i++) {
                bool showSlot = i < shownCols;
                _pkHomeSlots[i].style.display = _pkAwaySlots[i].style.display = showSlot ? DisplayStyle.Flex : DisplayStyle.None;
                if (!showSlot) continue;
                int kIdx = startIdx + i;
                byte hs = kIdx < _pkSpoilHN && kIdx < PkBufSlots ? _pkSpoilH[kIdx] : (byte)1;
                byte @as = kIdx < _pkSpoilAN && kIdx < PkBufSlots ? _pkSpoilA[kIdx] : (byte)1;
                StylePkSlot(_pkHomeSlots[i], ref _pkHomeState[i], hs);
                StylePkSlot(_pkAwaySlots[i], ref _pkAwayState[i], @as);
            }

            if (_barObject != null && _barVisible) SetBarVisible(false);
            SetPkVisible(true);
        }

        private static bool IsDecisiveShootout(int hN, int aN, int ph, int pa) =>
            (hN > 0 || aN > 0) && (hN <= 5 && aN <= 5 ? (ph > pa + (5 - aN) || pa > ph + (5 - hN)) : (hN == aN && ph != pa));

        private void BakePkDotTextures(bool light) {
            DestroyPkDotTextures();
            _pkTexLight = light;
            const int S = 28;
            float cx = (S - 1) * 0.5f, cy = (S - 1) * 0.5f;

            // 1. ● Scored
            Color green = light ? new Color(0.086f, 0.502f, 0.235f, 1f) : Set51.Mint;
            var bScore = new byte[S * S * 4];
            byte gr = (byte)Mathf.RoundToInt(green.r * 255f), gg = (byte)Mathf.RoundToInt(green.g * 255f), gb = (byte)Mathf.RoundToInt(green.b * 255f);
            float rad = 11.2f;
            for (int y = 0; y < S; y++)
                for (int x = 0; x < S; x++) {
                    float d = Mathf.Sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
                    float cov = Mathf.Clamp01(rad + 0.6f - d);
                    if (cov <= 0f) continue;
                    int o = (y * S + x) * 4;
                    bScore[o] = gr; bScore[o + 1] = gg; bScore[o + 2] = gb;
                    bScore[o + 3] = (byte)Mathf.RoundToInt(cov * 255f);
                }
            _pkTexScored = UploadPicture(null, new ArtworkPixels(S, S, bScore), new InvalidDataException("pk-dot-scored"));
            if (_pkTexScored != null) _pkTexScored.hideFlags = HideFlags.HideAndDontSave;

            // 2. ✕ Missed (crisp red X)
            Color red = light ? new Color(0.784f, 0.118f, 0.118f, 1f) : Set51.Red;
            var bMiss = new byte[S * S * 4];
            byte rr = (byte)Mathf.RoundToInt(red.r * 255f), rg = (byte)Mathf.RoundToInt(red.g * 255f), rb = (byte)Mathf.RoundToInt(red.b * 255f);
            float arm = 8.2f, halfT = 2.05f;
            for (int y = 0; y < S; y++)
                for (int x = 0; x < S; x++) {
                    float dx = x - cx, dy = y - cy;
                    if (Mathf.Abs(dx) > arm + 1.8f || Mathf.Abs(dy) > arm + 1.8f) continue;
                    // Distance to diagonal y = x and y = -x segments clamped to [-arm, arm]
                    float p1 = Mathf.Clamp((dx + dy) * 0.5f, -arm, arm);
                    float d1 = Mathf.Sqrt((dx - p1) * (dx - p1) + (dy - p1) * (dy - p1));
                    float p2 = Mathf.Clamp((dx - dy) * 0.5f, -arm, arm);
                    float d2 = Mathf.Sqrt((dx - p2) * (dx - p2) + (dy + p2) * (dy + p2));
                    float cov = Mathf.Clamp01(halfT + 0.55f - Mathf.Min(d1, d2));
                    if (cov <= 0f) continue;
                    int o = (y * S + x) * 4;
                    bMiss[o] = rr; bMiss[o + 1] = rg; bMiss[o + 2] = rb;
                    bMiss[o + 3] = (byte)Mathf.RoundToInt(cov * 255f);
                }
            _pkTexMissed = UploadPicture(null, new ArtworkPixels(S, S, bMiss), new InvalidDataException("pk-dot-missed"));
            if (_pkTexMissed != null) _pkTexMissed.hideFlags = HideFlags.HideAndDontSave;

            // 3. ○ Pending (hollow subtle circle)
            Color ringC = light ? new Color(0.10f, 0.14f, 0.22f, 0.36f) : Pc(189, 205, 224, .53f);
            var bPend = new byte[S * S * 4];
            byte pr = (byte)Mathf.RoundToInt(ringC.r * 255f), pg = (byte)Mathf.RoundToInt(ringC.g * 255f), pb = (byte)Mathf.RoundToInt(ringC.b * 255f);
            float rMid = 9.8f, rHalf = 1.35f;
            for (int y = 0; y < S; y++)
                for (int x = 0; x < S; x++) {
                    float d = Mathf.Sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
                    float cov = Mathf.Clamp01(rHalf + 0.55f - Mathf.Abs(d - rMid));
                    if (cov <= 0f) continue;
                    int o = (y * S + x) * 4;
                    bPend[o] = pr; bPend[o + 1] = pg; bPend[o + 2] = pb;
                    bPend[o + 3] = (byte)Mathf.RoundToInt(cov * ringC.a * 255f);
                }
            _pkTexPending = UploadPicture(null, new ArtworkPixels(S, S, bPend), new InvalidDataException("pk-dot-pending"));
            if (_pkTexPending != null) _pkTexPending.hideFlags = HideFlags.HideAndDontSave;
        }

        private void DestroyPkDotTextures() {
            try { if (_pkTexScored != null) UnityEngine.Object.Destroy(_pkTexScored); } catch (Exception) { }
            try { if (_pkTexMissed != null) UnityEngine.Object.Destroy(_pkTexMissed); } catch (Exception) { }
            try { if (_pkTexPending != null) UnityEngine.Object.Destroy(_pkTexPending); } catch (Exception) { }
            _pkTexScored = _pkTexMissed = _pkTexPending = null;
        }

        private void StylePkSlot(VisualElement dot, ref byte prev, byte state) {
            if (prev == state) return;
            prev = state; _pkUpdates++;
            Texture2D tex = state == 2 ? _pkTexScored : state == 3 ? _pkTexMissed : _pkTexPending;
            if (tex != null) SetPicture(dot, tex);
        }

        private void BuildInFmPkQueued() {
            try {
                if (_pkObject == null && !PrepareInFmDocument("pktrack")) return;
                if (_pkSteps == null) {
                    _pkCreateMs = 0d;
                    _pkSteps = BuildInFmPkSteps().GetEnumerator();
                }
                if (BuildSlice(ref _pkSteps, "pktrack", nameof(BuildInFmPkQueued), ref _pkCreateMs))
                    Plugin.L.LogInfo($"In-FM pktrack (lab): built hidden in {_pkCreateMs:0.0} ms across queue turns.");
            } catch (Exception e) {
                OnInFmPieceError("pktrack", e, DateTime.UtcNow, ref _pkBroken, ref _pkErrMatch, ref _pkErrCount, ref _pkRetryAt);
                HideInFmPk("build error");
            }
        }

        private IEnumerable<(string Piece, string Op)> BuildInFmPkSteps() {
            var (host, root, _) = CreateDocument(OwnName + "InFmPk", 2.15f, out var own);
            _pkObject = host; _pkSettings = own; root.pickingMode = PickingMode.Ignore;
            bool is720 = _pkBuilt720 = PpPanelScale() < 0.74f;
            bool thin = _pkBuiltThin = _uiThin && !_moveBroken;
            var look = _igLook.Id == "muk" ? Set51.Standard : _igLook;
            yield return ("pktrack", "CreateDocument");

            BakePkDotTextures(look.Light);
            yield return ("pktrack", "BakeDots");

            float minFs = 11.2f / PpPanelScale();
            float headFs = PpFs(11f, is720, minFs);
            float clubFs = PpFs(11.5f, is720, minFs);
            float scFs = PpFs(13f, is720, minFs + 1f);
            float topY = PpPx(PkTopY1080);
            float baseW = (is720 ? Mathf.Max(PpPx(PkBaseW1080), minFs * 18.8f) : PpPx(PkBaseW1080)) * InFmCfg.ScaleFactor("pktrack");
            float baseH = (is720 ? Mathf.Max(PpPx(PkBaseH1080), minFs * 4.85f) : PpPx(PkBaseH1080)) * InFmCfg.ScaleFactor("pktrack");
            _pkAppliedCols = 5;

            _pkHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _pkHolder.style.position = Position.Absolute;
            _pkHolder.style.left = _pkHolder.style.right = new StyleLength(0f);
            _pkHolder.style.top = new StyleLength(topY);
            _pkHolder.style.alignItems = new StyleEnum<Align>(Align.Center);

            _pkCard = new VisualElement { pickingMode = PickingMode.Ignore };
            _pkCard.style.display = DisplayStyle.None;
            _pkCard.style.width = _pkCard.style.minWidth = _pkCard.style.maxWidth = new StyleLength(baseW);
            _pkCard.style.minHeight = new StyleLength(baseH);
            _pkCard.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            Try(() => _pkCard.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            var cBg = CfgBg(look.Bg, "pktrack"); cBg.a = Mathf.Max(cBg.a, 0.95f);
            _pkCard.style.backgroundColor = new StyleColor(cBg);
            Set51.Frame(_pkCard, Set51.Club(look.ClubEdge), PpPx(1f));
            if (look.Id != "muk")
            {
                _pkCard.style.borderLeftColor = _pkCard.style.borderRightColor = _pkCard.style.borderBottomColor = new StyleColor(look.Border);
                Round(_pkCard, PpPx(look.Radius));
            }
            if (_clip) _pkCard.style.overflow = _hidden;
            Pad(_pkCard, PpPx(9f), PpPx(4f));

            _pkWrap = MakeFtCol();
            _pkWrap.style.flexGrow = new StyleFloat(1f);
            if (thin) {
                var bar = _mvPk.BuildHandleBar(this, _pkHolder, _pkCard, look, "승부차기", false, CentreX(baseW), topY * InFmTextK(), baseW,
                    f => _pkWrap.style.display = f ? DisplayStyle.None : DisplayStyle.Flex);
                if (bar.childCount > 0 && bar.ElementAt(0) is Label fl) fl.style.fontSize = new StyleLength(headFs);
                _pkCard.Add(bar);

                var headRow = MakeFtRow();
                _pkTagLbl = GoalLabel("승부차기 · 1번째 키커", headFs, look.Accent, bold: true);
                _pkTagLbl.style.flexGrow = new StyleFloat(1f);
                headRow.Add(_pkTagLbl);
                _pkWrap.Add(headRow);
            } else {
                var headRow = MakeFtRow();
                _pkTagLbl = GoalLabel("승부차기 · 1번째 키커", headFs, look.Accent, bold: true);
                _pkTagLbl.style.flexGrow = new StyleFloat(1f);
                headRow.Add(_pkTagLbl);
                if (!_moveBroken) _mvPk.AttachHeader(this, headRow, _pkHolder, _pkCard, look, false, CentreX(baseW), topY * InFmTextK(), baseW,
                    f => { if (_pkRowsCol != null) _pkRowsCol.style.display = f ? DisplayStyle.None : DisplayStyle.Flex; });
                _pkWrap.Add(headRow);
            }

            _pkRowsCol = MakeFtCol();
            _pkRowsCol.style.flexGrow = new StyleFloat(1f);
            _pkRowsCol.style.marginTop = new StyleLength(PpPx(2.5f));
            _pkRowsCol.Add(BuildPkTeamRow(look, is720, minFs, clubFs, scFs, 0f, out _pkHomeClub, _pkHomeSlots, out _pkHomeScoreLbl));
            _pkRowsCol.Add(BuildPkTeamRow(look, is720, minFs, clubFs, scFs, PpPx(2f), out _pkAwayClub, _pkAwaySlots, out _pkAwayScoreLbl));
            _pkWrap.Add(_pkRowsCol);

            _pkCard.Add(_pkWrap);
            _pkHolder.Add(_pkCard);
            root.Add(_pkHolder);

            Array.Clear(_pkHomeState, 0, PkMaxSlots);
            Array.Clear(_pkAwayState, 0, PkMaxSlots);
            for (int i = 0; i < PkMaxSlots; i++) {
                if (_pkTexPending != null) {
                    SetPicture(_pkHomeSlots[i], _pkTexPending);
                    SetPicture(_pkAwaySlots[i], _pkTexPending);
                }
                _pkHomeState[i] = _pkAwayState[i] = 1;
            }
            _pkHomeCache = _pkAwayCache = _pkHomeScCache = _pkAwayScCache = _pkTagCache = null;
            _pkVisible = false;
            yield return ("pktrack", "BuildTracker");
        }

        private VisualElement BuildPkTeamRow(InFmLook look, bool is720, float minFs, float clubFs, float scFs, float mt,
            out Label clubLbl, VisualElement[] slots, out Label scoreLbl) {
            var r = MakeFtRow();
            r.style.flexGrow = new StyleFloat(1f);
            r.style.alignItems = new StyleEnum<Align>(Align.Center);
            if (mt > 0f) r.style.marginTop = new StyleLength(mt);

            float clubW = is720 ? Mathf.Max(PpPx(66f), minFs * 5.8f) : PpPx(66f);
            clubLbl = GoalLabel("", clubFs, look.Text, bold: true);
            clubLbl.style.width = clubLbl.style.maxWidth = new StyleLength(clubW);
            clubLbl.style.minWidth = new StyleLength(0f);
            if (_clip) clubLbl.style.overflow = _hidden;
            clubLbl.style.marginRight = new StyleLength(PpPx(5f));
            clubLbl.style.flexShrink = new StyleFloat(1f);
            r.Add(clubLbl);

            float dotSz = is720 ? Mathf.Max(PpPx(12f), minFs * 0.98f) : PpPx(12f);
            float dotGap = PpPx(3.5f);
            for (int i = 0; i < PkMaxSlots; i++) {
                var c = slots[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                c.style.width = c.style.height = new StyleLength(dotSz);
                c.style.marginRight = new StyleLength(i < PkMaxSlots - 1 ? dotGap : 0f);
                c.style.flexShrink = new StyleFloat(0f);
                c.style.display = i < 5 ? DisplayStyle.Flex : DisplayStyle.None;
                r.Add(c);
            }

            var sp = new VisualElement { pickingMode = PickingMode.Ignore };
            sp.style.flexGrow = new StyleFloat(1f);
            sp.style.minWidth = new StyleLength(PpPx(6f));
            r.Add(sp);

            scoreLbl = GoalLabel("0", scFs, look.Text, bold: true);
            scoreLbl.style.minWidth = new StyleLength(scFs * 1.55f);
            scoreLbl.style.backgroundColor = new StyleColor(look.Cell);
            Round(scoreLbl, PpPx(3f));
            scoreLbl.style.flexShrink = new StyleFloat(0f);
            var scL = scoreLbl;   // CS1628: no ref/out param inside the lambda
            Try(() => scL.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            r.Add(scoreLbl);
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
            _pkSteps?.Dispose();
            _pkSteps = null;
            bool had = _pkObject != null;
            DestroyPkDotTextures();
            try { if (_pkObject != null) UnityEngine.Object.Destroy(_pkObject); } catch (Exception) { }
            try { if (_pkSettings != null) UnityEngine.Object.Destroy(_pkSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM pktrack (lab): removed (" + why + ").");
            _mvPk.Detach();
            _pkObject = null; _pkSettings = null;
            _pkHolder = _pkCard = _pkWrap = _pkRowsCol = null;
            _pkHomeClub = _pkAwayClub = _pkHomeScoreLbl = _pkAwayScoreLbl = _pkTagLbl = null;
            _pkHomeCache = _pkAwayCache = _pkHomeScCache = _pkAwayScCache = _pkTagCache = null;
            for (int i = 0; i < PkMaxSlots; i++) { _pkHomeSlots[i] = _pkAwaySlots[i] = null; _pkHomeState[i] = _pkAwayState[i] = 0; }
            _pkAppliedCols = -1;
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
