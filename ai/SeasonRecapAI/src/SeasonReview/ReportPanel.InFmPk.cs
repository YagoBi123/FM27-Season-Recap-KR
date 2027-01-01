using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Text.RegularExpressions;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview {
    /// <summary>infm-pktrack-v3 / pkdots-v1 (GEMINI-65, LAB, default OFF): compact broadcast kick tracker beside FM's board at top-centre, sudden-death pair expansion (max 10 then scroll), 4 s post-shootout hold.</summary>
    internal sealed partial class ReportPanel {
        private const float PkBaseW1080 = 320f, PkBaseH1080 = 108f, PkTopY1080 = 14f, PkExtraColW1080 = 26f;
        private const int PkMaxSlots = 10, PkBufSlots = 32;
        private const double PkEndHoldSec = 4.0;

        private VisualElement _pkGroundMark;
        private readonly Label[] _pkGroundHome = new Label[5], _pkGroundAway = new Label[5];
        private bool _pkGround;
        private GameObject _pkObject;
        private PanelSettings _pkSettings;
        private VisualElement _pkHolder, _pkCard, _pkWrap, _pkRowsCol;
        private Label _pkHomeClub, _pkAwayClub, _pkHomeScoreLbl, _pkAwayScoreLbl, _pkTagLbl;
        private readonly VisualElement[] _pkHomeSlots = new VisualElement[PkMaxSlots], _pkAwaySlots = new VisualElement[PkMaxSlots];
        private readonly byte[] _pkHomeState = new byte[PkMaxSlots], _pkAwayState = new byte[PkMaxSlots];
        private readonly byte[] _pkSpoilH = new byte[PkBufSlots], _pkSpoilA = new byte[PkBufSlots];
        private readonly byte[] _pkCurH = new byte[PkBufSlots], _pkCurA = new byte[PkBufSlots];
        private Texture2D _pkTexScored, _pkTexMissed, _pkTexPending;
        private Label _pkStamp, _pkFoldLabel;
        private readonly Label[] _pkNumbers = new Label[PkMaxSlots];
        private readonly string[] _pkNumberCache = new string[PkMaxSlots];
        private int _pkFirst = 1, _pkCurrent = 1;
        private bool _pkNarrow;
        private VisualElement _pkHead;
        private float _pkUnit, _pkOpenHeight, _pkClubWidth;
        private string _pkHomeFull, _pkAwayFull;
        private Action<float, float> _pkReflow;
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
        private string _pkEarlyOf;   // pk-early-v1: one log line a match
        private readonly Queue<(DateTime At, int H, int A, int N, int M, byte[] Home, byte[] Away)> _pkDelay = new();
        private IEnumerator<(string Piece, string Op)> _pkSteps;
        private Action _pkBuildAction;
        private long _pkTicks, _pkTicksMax, _pkFrames, _pkUpdates, _pkShownFrames;
        private double _pkCreateMs = -1;

        private void TickInFmPk() {
            var now = DateTime.UtcNow;
            if (!PensOn) { if (_pkObject != null || _pkSteps != null) HideInFmPk("off"); return; }
            if (!CanRunInFmPiece("pktrack", now, ref _pkBroken, ref _pkErrMatch, ref _pkErrCount, ref _pkRetryAt)) return;
            long t0 = Stopwatch.GetTimestamp();
            try {
                _pkFrames++;
                var m = LiveMatch.MatchNow;
                if (m == null && (PkUp || _pkEnded) && LiveMatch.FullTimeNow is { } ft &&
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

                bool wantThin = !_moveBroken;   // line-v1: one line has no header row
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
            VisualElement bug = null;
            var q = new Queue<VisualElement>();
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
            for (int i = n; i < Math.Min(end, dst.Length); i++) dst[i] = 1; // score-only update: the kick order is not known yet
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
            // pk-early-v1 (FM코리아 햇반맨 01-01 '경기시작할때 정보판이 계속 승부차기로 시작', a league match at 0:0): no shoot-out begins before the
            // 90th minute. A pair in brackets in FM's score text counts from the 90th minute only (and never when it is the aggregate of a two-legged
            // tie); FM's own period is not believed while the clock runs between the 1st and the 89th minute (a clock at 0 may be the shoot-out's own).
            if ((pk || marked) && !m.done && !IsFullTimePeriod(p)) {
                int minute = FirstMinuteNumber(m.matchClock);
                bool agg = marked && m.AggHome is int gh && m.AggAway is int ga && (gh == bh && ga == ba || gh == ba && ga == bh);
                // pk-early-v2 (햇반맨 01-02 '모든경기 나옵니다'): while FM's period names a half, the break or extra time the pair in brackets is
                // something else (it showed from kick-off in every match), and with no period and no clock it is not believed either.
                bool play = p.Equals("FirstHalf", StringComparison.OrdinalIgnoreCase) || p.Equals("SecondHalf", StringComparison.OrdinalIgnoreCase)
                    || IsHalfTimePeriod(p) || p.Contains("extra", StringComparison.OrdinalIgnoreCase) || p.Contains("half", StringComparison.OrdinalIgnoreCase);
                bool noPeriod = pk && minute >= 1 && minute < 90, noPair = marked && (!pk || noPeriod) && (agg || play || minute < 90);
                if (now != default && (noPeriod || noPair || minute < 90) && _pkEarlyOf != (m.date + m.home + m.away)) {
                    _pkEarlyOf = m.date + m.home + m.away;
                    try { Plugin.L.LogInfo($"[pk] early: period='{p}' score='{m.mscore}' {m.hs}-{m.@as} clock='{m.matchClock}' agg={m.AggHome}-{m.AggAway} -> {(noPeriod || noPair ? "not a shoot-out" : "kept")}"); } catch (Exception) { }
                }
                if (noPeriod) pk = false;
                if (noPair) marked = false;
            }
            if (!pk && !(marked && Whole(m.hs) >= 0 && Whole(m.hs) == Whole(m.@as))
                && !(now != default && PkUp && (m.done || IsFullTimePeriod(p)))) return false;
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

            if (PensBar(now, m)) { SetPkVisible(false); return; }   // bar-moments-v1
            if (_pkEnded && (now - _pkEndAt).TotalSeconds >= PkEndHoldSec) { SetPkVisible(false); return; }
            if (_pkCard == null) return;

            var look = PushLook(FamilyLook("other"));
            if (!StepPkLine(m, FamilyLook("other"), now)) return;
            if (_pkLineOn) { SetPkVisible(true); return; }
            SetPkClub(_pkHomeClub, ref _pkHomeCache, ref _pkHomeFull, m.home);
            SetPkClub(_pkAwayClub, ref _pkAwayCache, ref _pkAwayFull, m.away);
            SetPkText(_pkHomeScoreLbl, ref _pkHomeScCache, ScoreText(Math.Max(0, _pkSpoilPh)));
            SetPkText(_pkAwayScoreLbl, ref _pkAwayScCache, ScoreText(Math.Max(0, _pkSpoilPa)));

            // Sudden death adds dots in pairs (Home + Away), max 10 shown then window-scrolls to keep latest rounds in view.
            int rounds = Math.Max(5, Math.Max(_pkSpoilHN, _pkSpoilAN) + (!_pkEnded && _pkSpoilHN == _pkSpoilAN && _pkSpoilHN >= 5 ? 1 : 0));
            int shownCols = Math.Min(_pkGround ? _pkGroundHome.Length : PkMaxSlots, rounds);
            int startIdx = Math.Max(0, rounds - shownCols);

            if (shownCols != _pkAppliedCols) {
                _pkAppliedCols = shownCols;
                BindPkSize();
            }

            int current = _pkEnded ? Math.Max(_pkSpoilHN, _pkSpoilAN)
                : Math.Max(Math.Min(_pkSpoilHN, _pkSpoilAN) + 1, Math.Max(_pkSpoilHN, _pkSpoilAN));
            if (_pkFirst != startIdx + 1 || _pkCurrent != current)
            {
                _pkFirst = startIdx + 1;
                _pkCurrent = current;
                UpdatePkNumbers();
            }

            string headTxt;
            Color headCol = look.Accent;
            if (_pkEnded) {
                bool known = m.homeWon != m.awayWon || _pkSpoilPh != _pkSpoilPa;
                bool ourWin = (m.homeWon != m.awayWon ? m.homeWon : _pkSpoilPh > _pkSpoilPa) == m.mineHome;
                headTxt = !known ? "승부차기 · 종료" : ourWin ? "승부차기 · 승리" : "승부차기 · 패배";
                headCol = !known ? look.Dim : ourWin ? look.Accent : look.CancelEdge;
            } else {
                int kickerRound = current;
                headTxt = "승부차기 · " + ScoreText(kickerRound) + "번째 키커";
            }
            if (_pkTagLbl != null) _pkTagLbl.style.color = new StyleColor(look.Family ? look.HeadText : headCol);
            SetPkText(_pkTagLbl, ref _pkTagCache, headTxt);

            for (int i = 0; i < PkMaxSlots; i++) {
                bool showSlot = i < shownCols;
                _pkHomeSlots[i].style.display = _pkAwaySlots[i].style.display = showSlot ? DisplayStyle.Flex : DisplayStyle.None;
                if (!showSlot) continue;
                int kIdx = startIdx + i;
                byte hs = kIdx < _pkSpoilHN && kIdx < PkBufSlots ? _pkSpoilH[kIdx] : (byte)1;
                byte @as = kIdx < _pkSpoilAN && kIdx < PkBufSlots ? _pkSpoilA[kIdx] : (byte)1;
                if (_pkGround)
                {
                    GroundKick(_pkGroundHome[i], ref _pkHomeState[i], hs, look);
                    GroundKick(_pkGroundAway[i], ref _pkAwayState[i], @as, look);
                    continue;
                }
                StylePkSlot(_pkHomeSlots[i], ref _pkHomeState[i], hs);
                StylePkSlot(_pkAwaySlots[i], ref _pkAwayState[i], @as);
            }

            SetPkVisible(true);
        }

        private static bool IsDecisiveShootout(int hN, int aN, int ph, int pa) =>
            (hN > 0 || aN > 0) && (hN <= 5 && aN <= 5 ? (ph > pa + (5 - aN) || pa > ph + (5 - hN)) : (hN == aN && ph != pa));

        // The same three high-contrast symbols work on paper and dark surfaces.
        // Bake once in the existing queue, never on a kick, a correction or a theme change.
        private void BakePkDotTextures() {
            const int n = 32;
            var pixels = new Color32[n * n];
            for (int kind = 0; kind < 3; ++kind) {
                Color32 ink = kind == 0 ? new Color32(10, 107, 76, 255)
                    : kind == 1 ? new Color32(172, 57, 47, 255) : new Color32(120, 137, 150, 255);
                for (int y = 0; y < n; ++y)
                    for (int x = 0; x < n; ++x) {
                        float dx = x - 15.5f, dy = y - 15.5f;
                        float r = Mathf.Sqrt(dx * dx + dy * dy);
                        float coverage = kind == 2 ? 1.95f - Mathf.Abs(r - 12.4f) : 15.5f - r;
                        float white = 0;
                        if (kind == 0) {
                            // Check mark from (-7,0) through (-2,-6) to (7,7). Y increases upward.
                            float t = Mathf.Clamp01(((dx + 7f) * 5f - dy * 6f) / 61f);
                            float u = Mathf.Clamp01(((dx + 2f) * 9f + (dy + 6f) * 13f) / 250f);
                            float ax = dx + 7f - t * 5f, ay = dy + t * 6f;
                            float bx = dx + 2f - u * 9f, by = dy + 6f - u * 13f;
                            white = 2.25f - Mathf.Sqrt(Mathf.Min(ax * ax + ay * ay, bx * bx + by * by));
                        } else if (kind == 1) {
                            float a = Mathf.Abs(dx), b = Mathf.Abs(dy);
                            float p = Mathf.Min(5.3f, (a + b) * .5f);
                            white = 2.35f - Mathf.Sqrt((a - p) * (a - p) + (b - p) * (b - p));
                        }
                        float mix = Mathf.Clamp01(white);
                        pixels[y * n + x] = new Color32((byte)(ink.r + (255 - ink.r) * mix),
                            (byte)(ink.g + (255 - ink.g) * mix), (byte)(ink.b + (255 - ink.b) * mix),
                            (byte)(255f * Mathf.Clamp01(coverage)));
                    }
                var tex = new Texture2D(n, n, TextureFormat.RGBA32, false);
                if (kind == 0) _pkTexScored = tex;
                else if (kind == 1) _pkTexMissed = tex;
                else _pkTexPending = tex;
                tex.hideFlags = HideFlags.HideAndDontSave;
                tex.wrapMode = TextureWrapMode.Clamp;
                tex.filterMode = FilterMode.Bilinear;
                tex.SetPixels32(pixels);
                tex.Apply(false, true);
            }
        }

        private void DestroyPkDotTextures() {
            try { if (_pkTexScored != null) UnityEngine.Object.Destroy(_pkTexScored); } catch (Exception) { }
            try { if (_pkTexMissed != null) UnityEngine.Object.Destroy(_pkTexMissed); } catch (Exception) { }
            try { if (_pkTexPending != null) UnityEngine.Object.Destroy(_pkTexPending); } catch (Exception) { }
            _pkTexScored = _pkTexMissed = _pkTexPending = null;
        }

        private void GroundKick(Label glyph, ref byte previous, byte state, InFmLook look)
        {
            if (previous == state) return;
            previous = state;
            glyph.text = state == 2 ? "○" : state == 3 ? "×" : "—";
            glyph.style.color = new StyleColor(state == 2 ? look.Accent : state == 3 ? look.CancelEdge : look.Muted);
            _pkUpdates++;
        }

        // Preserve native pictures for other styles and the cumulative score
        // supplied by the spoiler gate. Repaint only the last five attempts.
        private void SwitchGroundKicks(VisualElement[] slots, Label[] labels, byte[] states, InFmLook look)
        {
            for (int i = 0; i < labels.Length; i++)
            {
                var dot = slots[i];
                byte state = states[i];
                states[i] = 0;
                if (_pkGround)
                {
                    if (labels[i] == null)
                    {
                        var glyph = labels[i] = BandLabel(dot, look.Text);
                        glyph.style.left = glyph.style.top = 0;
                        glyph.style.width = glyph.style.height = new StyleLength(Length.Percent(100));
                        glyph.style.fontSize = Mathf.Max(12f / PpPanelScale(), 16f * _pkUnit);
                    }
                    dot.style.backgroundImage = new StyleBackground(StyleKeyword.None);
                    SetScorerDisplay(labels[i], true);
                    GroundKick(labels[i], ref states[i], state, look);
                }
                else
                {
                    if (labels[i] != null) SetScorerDisplay(labels[i], false);
                    StylePkSlot(dot, ref states[i], state);
                }
            }
        }

        private void StylePkSlot(VisualElement dot, ref byte prev, byte state) {
            if (prev == state) return;
            prev = state; _pkUpdates++;
            Texture2D tex = state == 2 ? _pkTexScored : state == 3 ? _pkTexMissed : _pkTexPending;
            if (tex != null) SetPicture(dot, tex);
        }

        private void BuildInFmPkQueued() {
            if (R3KickHold()) return;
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
            _pkBuilt720 = PpPanelScale() < 0.74f;
            bool thin = _pkBuiltThin = !_moveBroken;
            yield return ("pktrack", "CreateDocument");
            BakePkDotTextures();
            yield return ("pktrack", "BakeDots");

            var look = PushLook(FamilyLook("other"));   // Re-resolve after the final warm-up yield.
            _pkUnit = Mathf.Max(PpPx(1f), 12f / (14f * PpPanelScale())) * InFmCfg.ScaleFactor("pktrack");
            float headFs = 15f * _pkUnit;
            float topY = PpPx(PkTopY1080);
            float baseW = PkBaseW1080 * _pkUnit;
            _pkAppliedCols = 5;

            _pkHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _pkHolder.style.position = Position.Absolute;
            _pkHolder.style.left = _pkHolder.style.right = new StyleLength(0f);
            _pkHolder.style.top = new StyleLength(topY);
            _pkHolder.style.alignItems = new StyleEnum<Align>(Align.Center);

            _pkCard = new VisualElement { pickingMode = PickingMode.Ignore };
            _pkCard.style.display = DisplayStyle.None;
            _pkCard.style.width = _pkCard.style.minWidth = _pkCard.style.maxWidth = new StyleLength(baseW);
            _pkCard.style.minHeight = new StyleLength(PkBaseH1080 * _pkUnit);
            _pkCard.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            Try(() => _pkCard.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            if (_clip) _pkCard.style.overflow = _hidden;
            _pkWrap = MakeFtCol();
            _pkWrap.style.flexGrow = new StyleFloat(1f);
            if (thin) {
                var bar = _mvPk.BuildHandleBar(this, _pkHolder, _pkCard, look, "승부차기", false, CentreX(baseW), topY * InFmTextK(), baseW,
                    f => { DressPk(f); _pkCard.style.minHeight = f ? 0f : _pkOpenHeight; });
                if (bar.childCount > 0 && bar.ElementAt(0)?.TryCast<Label>() is { } fl) {
                    _pkFoldLabel = fl;
                    fl.style.fontSize = new StyleLength(headFs);
                }
                _pkCard.Add(bar);
            }
            _pkHead = MakeFtRow();
            _pkHead.style.alignItems = new StyleEnum<Align>(Align.Center);
            _pkHead.style.minHeight = 30f * _pkUnit;
            _pkStamp = GoalLabel("PK", 16f * _pkUnit, look.Text, bold: true);
            _pkStamp.style.width = 42f * _pkUnit;
            _pkStamp.style.alignSelf = new StyleEnum<Align>(Align.Stretch);
            _pkStamp.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            _pkStamp.style.flexShrink = 0f;
            _pkHead.Add(_pkStamp);
            _pkTagLbl = GoalLabel("승부차기 · 1번째 키커", headFs, look.Accent, bold: true);
            _pkTagLbl.style.marginLeft = 9f * _pkUnit;
            _pkTagLbl.style.flexGrow = _pkTagLbl.style.flexShrink = 1f;
            _pkHead.Add(_pkTagLbl);
            if (!thin && !_moveBroken) _mvPk.AttachHeader(this, _pkHead, _pkHolder, _pkCard, look, false,
                CentreX(baseW), topY * InFmTextK(), baseW, f => {
                    if (_pkRowsCol != null) _pkRowsCol.style.display = f ? DisplayStyle.None : DisplayStyle.Flex;
                    _pkCard.style.minHeight = f ? 0f : _pkOpenHeight;
                });
            _pkWrap.Add(_pkHead);

            _pkRowsCol = MakeFtCol();
            _pkRowsCol.style.flexGrow = new StyleFloat(1f);
            // The spacer and tail mirror the two team rows. Build once, move the numbers with the dots.
            var ordinals = MakeFtRow();
            Pad(ordinals, 9f * _pkUnit, 0);
            var spacer = new VisualElement { pickingMode = PickingMode.Ignore };
            spacer.style.flexGrow = 1f;
            ordinals.Add(spacer);
            for (int i = 0; i < PkMaxSlots; i++) {
                var label = _pkNumbers[i] = GoalLabel("", Mathf.Max(12f / PpPanelScale(), 14f * _pkUnit), look.Dim, bold: true);
                label.style.flexShrink = 0f;
                label.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                ordinals.Add(label);
            }
            var tail = new VisualElement { pickingMode = PickingMode.Ignore };
            tail.style.width = 29f * _pkUnit;
            tail.style.flexShrink = 0f;
            ordinals.Add(tail);
            _pkRowsCol.Add(ordinals);
            _pkRowsCol.Add(BuildPkTeamRow(look, out _pkHomeClub, _pkHomeSlots, out _pkHomeScoreLbl));
            _pkRowsCol.Add(BuildPkTeamRow(look, out _pkAwayClub, _pkAwaySlots, out _pkAwayScoreLbl));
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
            RefreshPkLook();
            BindPkSize();
            yield return ("pktrack", "BuildTracker");
        }

        private VisualElement BuildPkTeamRow(InFmLook look, out Label clubLbl, VisualElement[] slots, out Label scoreLbl) {
            var row = MakeFtRow();
            row.style.flexGrow = 1f;
            row.style.alignItems = new StyleEnum<Align>(Align.Center);
            Pad(row, 9f * _pkUnit, 0);
            clubLbl = GoalLabel("", 15f * _pkUnit, look.Text, bold: true);
            clubLbl.style.flexGrow = clubLbl.style.flexShrink = 1f;
            clubLbl.style.minWidth = 0f;
            clubLbl.style.marginRight = 4f * _pkUnit;
            row.Add(clubLbl);
            for (int i = 0; i < PkMaxSlots; i++) {
                var dot = slots[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                dot.style.flexShrink = 0f;
                dot.style.display = i < 5 ? DisplayStyle.Flex : DisplayStyle.None;
                row.Add(dot);
            }
            scoreLbl = GoalLabel("0", 18f * _pkUnit, look.Text, bold: true);
            scoreLbl.style.width = 29f * _pkUnit;
            scoreLbl.style.flexShrink = 0f;
            scoreLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            row.Add(scoreLbl);
            return row;
        }

        // Width grows by one natural column per sudden-death pair. Keep the mover’s
        // saved ratios and corner zoom instead of pinning a fresh width over them.
        private void BindPkSize() {
            if (_pkLineOn)
            {
                if (!_moveBroken) _mvPk.BindReflow(_pkLineWide, _pkLineHigh, _pkReflow ??= LayoutPkCard);
                else LayoutPkCard(_pkLineWide, _pkLineHigh);
                return;
            }
            float w = (PkBaseW1080 + (_pkAppliedCols - 5) * PkExtraColW1080) * _pkUnit;
            float h = PkBaseH1080 * _pkUnit;
            if (!_moveBroken) _mvPk.BindReflow(w, h, _pkReflow ??= LayoutPkCard);
            else LayoutPkCard(w, h);
        }

        private void UpdatePkNumbers() {
            for (int i = 0; i < PkMaxSlots; i++) {
                var label = _pkNumbers[i];
                if (label == null) continue;
                label.style.display = i < _pkAppliedCols ? DisplayStyle.Flex : DisplayStyle.None;
                int number = _pkFirst + i;
                bool show = i < _pkAppliedCols && (!_pkNarrow || i == 0 || number == _pkCurrent);
                SetPkText(label, ref _pkNumberCache[i], show ? ScoreText(number) : "");
            }
        }

        private void LayoutPkCard(float w, float h) {
            if (_pkCard == null || _pkAppliedCols < 5) return;
            if (_pkLineOn && _pkLineView != null)
            {   // the line keeps its proportions; a drag of the edge makes all of it larger
                float k = w / _pkLineView.W; LayLine(_pkLineView, k);
                _pkOpenHeight = _pkLineView.High * k;
                _pkCard.style.width = _pkCard.style.minWidth = _pkCard.style.maxWidth = new StyleLength(w);
                _pkCard.style.minHeight = _mvPk.Folded ? 0f : _pkOpenHeight;
                return;
            }
            _pkOpenHeight = h;
            _pkCard.style.width = _pkCard.style.minWidth = _pkCard.style.maxWidth = new StyleLength(w);
            _pkCard.style.minHeight = _mvPk.Folded ? 0f : h;
            float u = _pkUnit;
            float stride = Mathf.Clamp((w - Mathf.Min(172f * u, w * .49f)) / _pkAppliedCols, 10f * u, 26f * u);
            float size = Mathf.Max(8f * u, Mathf.Min(stride - 3f * u, (h - 53f * u) * .5f));
            _pkNarrow = stride * PpPanelScale() < 19f;
            float numberWidth = _pkNarrow ? Mathf.Max(stride, 19f / PpPanelScale()) : stride;
            float inset = (stride - numberWidth) * .5f;
            UpdatePkNumbers();
            for (int i = 0; i < PkMaxSlots; i++) {
                var home = _pkHomeSlots[i].style;
                var away = _pkAwaySlots[i].style;
                // Let two digits use the gap without changing the dot centre.
                _pkNumbers[i].style.width = numberWidth;
                _pkNumbers[i].style.marginLeft = inset - (stride - size) * .5f;
                _pkNumbers[i].style.marginRight = inset + (stride - size) * .5f;
                home.width = home.height = away.width = away.height = size;
                home.marginRight = away.marginRight = stride - size;
            }
            _pkClubWidth = w - 60f * u - stride * _pkAppliedCols;
            FitPkClub(_pkHomeClub, _pkHomeFull);
            FitPkClub(_pkAwayClub, _pkAwayFull);
        }

        private void SetPkClub(Label label, ref string cache, ref string full, string raw) {
            raw ??= "";
            if (cache == raw) return;
            cache = raw;
            full = string.IsNullOrWhiteSpace(raw) ? "?" : NoEmoji(raw.Trim());
            FitPkClub(label, full);
            _pkUpdates++;
        }

        // Keep the complete normalized name separate from the fitted label. Only a
        // team change or a real reflow revisits this, so widening restores all words.
        private void FitPkClub(Label label, string full) {
            if (string.IsNullOrEmpty(full)) return;
            float fs = 15f * _pkUnit;
            float room = _pkClubWidth / (.7f * fs);
            string fitted = BandNameText(full, false, room, false);
            if (BandEm(fitted) > room)
                fitted = System.Globalization.StringInfo.GetNextTextElement(full) + ".";
            label.style.fontSize = Mathf.Clamp(_pkClubWidth / BandEm(fitted), .7f * fs, fs);
            if (label.text != fitted) label.text = fitted;
        }

        // Paint existing controls only. Never inspect the match or rebuild the tracker
        // when a style changes mid-shootout, including during the post-result hold.
        private void RefreshPkLook() {
            if (_pkCard == null || _pkAwayScoreLbl == null || _pkLineOn && !_mvPk.Folded) return;
            var look = PushLook(FamilyLook("other"));
            float u = _pkUnit;
            var bg = CfgBg(look.Bg, "pktrack");
            bg.a = Mathf.Max(bg.a, .95f);
            if (look.Family) ApplyCompactFrame(_pkCard, look, u);
            else {
                Set51.Frame(_pkCard, look.Id == "muk" ? Set51.Edge : Set51.Club(look.ClubEdge), u);
                _pkCard.style.borderLeftColor = _pkCard.style.borderRightColor = _pkCard.style.borderBottomColor = new StyleColor(look.Border);
                Round(_pkCard, u * (look.Id == "muk" ? 10f : look.Radius));
            }
            _pkCard.style.backgroundColor = new StyleColor(bg);
            GroundHeader(ref _pkGroundMark, _pkHead, look, u);
            if (_pkGround != (look.Id == "g"))
            {
                _pkGround = look.Id == "g";
                SwitchGroundKicks(_pkHomeSlots, _pkGroundHome, _pkHomeState, look);
                SwitchGroundKicks(_pkAwaySlots, _pkGroundAway, _pkAwayState, look);
            }
            _pkHead.style.backgroundColor = new StyleColor(look.Family ? look.Head : bg);
            _pkHead.style.borderBottomWidth = u;
            bool paper = look.Id == "e";
            _pkHead.style.borderBottomColor = _pkRowsCol.style.borderTopColor = new StyleColor(paper ? look.Text : look.Divider);
            _pkRowsCol.style.marginTop = paper ? u : 0f;
            _pkRowsCol.style.borderTopWidth = paper ? u : 0f;
            _pkAwayClub.parent.style.borderTopWidth = u;
            _pkAwayClub.parent.style.borderTopColor = new StyleColor(look.Divider);
            _pkStamp.style.display = look.Family ? DisplayStyle.Flex : DisplayStyle.None;
            for (int i = 0; i < PkMaxSlots; i++)
                if (_pkNumbers[i] != null) _pkNumbers[i].style.color = new StyleColor(look.Text);
            _pkStamp.style.color = new StyleColor(look.OnAccent);
            _pkStamp.style.backgroundColor = new StyleColor(look.Accent);
            _pkTagLbl.style.color = new StyleColor(look.Family ? look.HeadText : look.Accent);
            if (_pkFoldLabel != null) _pkFoldLabel.style.color = new StyleColor(look.Text);
            _pkHomeClub.style.color = _pkAwayClub.style.color =
                _pkHomeScoreLbl.style.color = _pkAwayScoreLbl.style.color = new StyleColor(look.Text);
            _pkHomeScoreLbl.style.backgroundColor = _pkAwayScoreLbl.style.backgroundColor =
                new StyleColor(look.Family ? Color.clear : look.Cell);
        }

        private void SetPkVisible(bool on) {
            if (_pkCard == null || _pkVisible == on) return;
            _pkVisible = on; if (!on) _mvPk.ClearHot();
            SoftShow(_pkCard, on);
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
            FreeLine(ref _pkLineView); _pkLine = null; _pkLineKey = null; _pkLineOn = false; _pkLineWide = _pkLineHigh = 0f;
            try { if (_pkObject != null) UnityEngine.Object.Destroy(_pkObject); } catch (Exception) { }
            try { if (_pkSettings != null) UnityEngine.Object.Destroy(_pkSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM pktrack (lab): removed (" + why + ").");
            _mvPk.Detach();
            _pkObject = null; _pkSettings = null;
            _pkGround = false;
            Array.Clear(_pkGroundHome, 0, _pkGroundHome.Length);
            Array.Clear(_pkGroundAway, 0, _pkGroundAway.Length);
            _pkHolder = _pkCard = _pkWrap = _pkRowsCol = _pkHead = _pkGroundMark = null;
            _pkStamp = _pkFoldLabel = null;
            _pkHomeFull = _pkAwayFull = null;
            _pkHomeClub = _pkAwayClub = _pkHomeScoreLbl = _pkAwayScoreLbl = _pkTagLbl = null;
            _pkHomeCache = _pkAwayCache = _pkHomeScCache = _pkAwayScCache = _pkTagCache = null;
            for (int i = 0; i < PkMaxSlots; i++) { _pkHomeSlots[i] = _pkAwaySlots[i] = null; _pkHomeState[i] = _pkAwayState[i] = 0; }
            Array.Clear(_pkNumbers, 0, PkMaxSlots);
            Array.Clear(_pkNumberCache, 0, PkMaxSlots);
            _pkFirst = _pkCurrent = 1;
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
