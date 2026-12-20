using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;
using Fixture = SeasonReview.LiveMatch.OtherScore;
using Standing = SeasonReview.LiveMatch.OtherRow;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private readonly record struct Flash(Fixture Score, DateTime At, bool Home, bool Away, bool RivalHome, string Rank, string Zone, string Race);
        private bool _othergoalOn, _otherAll, _ogBroken, _ogDirty;
        private string _ogKey, _ogHome, _ogAway;
        private DateTime _ogLook, _ogPoll, _ogStart, _ogLog;
        private long _ogFrames, _ogTicks;
        private int _ogCount, _ogTeams, _ogShown;
        private Fixture[] _ogLast = new Fixture[64], _ogScores = new Fixture[64];
        private Standing[] _ogBefore = new Standing[64], _ogTable = new Standing[64];
        private readonly List<Flash> _ogQueue = new(16);
        private GameObject _ogObject;
        private PanelSettings _ogSettings;

        // Rival toast. The stock dimensions are in 1920 × 1080 reference pixels.
        private const double OgDuration = 6d, OgFade = .4d;
        private static float OgCardWidth => PpPx(314f);
        private static float OgCardHeight => PpPx(86f);
        private float _ogWidth, _ogHeight;
        private bool _ogWide, _ogHasSignal;
        private Texture2D _ogSignalTex;
        private VisualElement _ogSignal, _ogTitle;
        private readonly VisualElement[] _ogBadges = new VisualElement[2];
        private string _ogFixtureScore, _ogRivalScore;
        private VisualElement _ogHolder, _ogBox, _ogBody;
        private Label _ogFold;
        private readonly Label[] _ogLabels = new Label[8];
        private readonly string[] _ogText = new string[8];
        private readonly VisualElement[] _ogCrests = new VisualElement[2];
        private readonly VisualElement[] _ogCrestChips = new VisualElement[2];
        private readonly Texture2D[] _ogTex = new Texture2D[2];
        private Task<(ArtworkPixels Home, ArtworkPixels Away)> _ogDecode;
        private string _ogCrestKey, _ogFoldText;
        private int _ogUpload, _ogScored = -1;
        private Action _ogClose, _ogBuild;
        private bool _ogReady, _ogHeld;
        private float _ogOpacity;
        private double _ogBuildMs;
        private IEnumerator<(string Piece, string Op)> _ogSteps;

        private DateTime _ogPaused;
        private bool OtherBlockedByScorer => IsInFmScorerShowing && _scorerPlace == "tr" && !_mvOther.HasCustomPos;

        private void TickInFmOther()
        {
            if (_ogBroken) return;
            if (!_othergoalOn) { if (_ogKey != null) ResetOther(); return; }
            long start = Stopwatch.GetTimestamp(); var now = DateTime.UtcNow;
            try {
                _ogFrames++;
                if (now >= _ogLook) { _ogLook = now.AddMilliseconds(250); LookOther(now); }
                if (_ogShown == 0 || (_ogDirty && _ogHeld)) return;
                if (OtherBlockedByScorer) {
                    if (!_ogDirty && _ogPaused == default) {
                        _ogPaused = now; _mvOther.ClearHot(); SetHtDisplay(_ogHolder, false);
                    }
                    return;
                }
                if (_ogPaused != default) {
                    _ogStart += now - _ogPaused; _ogPaused = default;
                    if (!_ogDirty) SetHtDisplay(_ogHolder, true);
                }
                if (!_ogReady || _ogDirty || _ogDecode is { IsCompleted: true })
                    EnqueueBuild("othergoal", _ogBuild ??= BuildOtherQueued, true);
                if (!_ogReady || _ogDirty) return;
                _mvOther.Tick(this, _ogKey, true, _ogClose);
                if (_ogShown == 0) return;
                double age = (now - _ogStart).TotalSeconds;
                if (age >= OgDuration) { CloseOther(); return; }
                float a = PieceStock("other") ? Mathf.Clamp01((float)((OgDuration - age) / OgFade)) : 1f;
                if (a != _ogOpacity) _ogBox.style.opacity = _ogOpacity = a;
            }
            catch (Exception e) { FailOther(e); }
            finally {
                try {
                    long elapsed = Stopwatch.GetTimestamp() - start;
                    if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.OtherGoal, elapsed);
                    _ogTicks += elapsed;
                    if (_ogLog == default) _ogLog = now;
                    if ((now - _ogLog).TotalSeconds >= 60) {
                        Plugin.L.LogInfo($"In-FM othergoal last minute: {_ogFrames} frames, {_ogTicks * 1e6 / Stopwatch.Frequency / _ogFrames:0.00} µs/frame.");
                        _ogFrames = _ogTicks = 0; _ogLog = now;
                    }
                } catch (Exception) { }
            }
        }

        private void LookOther(DateTime now)
        {
            var m = LiveMatch.MatchNow;
            if (_open || m == null || m.replay == "True" || IsHalfTimePeriod(m.period) || IsMatchFinished(m.done, m.period, m.time)
                || LiveMatch.CardNow is not { } c) { if (_ogKey != null) ResetOther(); return; }
            if (_ogHome != c.Home || _ogAway != c.Away || _ogKey != (m.date ?? "")) {
                ResetOther(); _ogHome = c.Home; _ogAway = c.Away; _ogKey = m.date ?? "";
            }
            bool held = _ogHeld = InFmStatsHeld;
            // A queued race entry includes our point gap even when rank arrows are absent.
            if (!held && now >= _ogPoll && InFmTimeLeft()) { _ogPoll = now.AddSeconds(1); PollOther(now, m.comp); }
            if (_ogShown > 0 && !_ogDirty && _ogPaused == default && (now - _ogStart).TotalSeconds >= OgDuration) CloseOther();
            if (_ogShown == 0 && !held && _ogQueue.Count > 0 && !OtherBlockedByScorer && (now - _ogStart).TotalSeconds >= OgDuration
                && (now - _ogQueue[0].At).TotalSeconds >= _ifDelay && !_mvOther.IsClosed(_ogKey)) {
                _ogShown = 1; _ogDirty = true;
            }
        }

        private static bool OtherLeagueMatch(string competition, string division)
        {
            if (string.IsNullOrWhiteSpace(competition)) return true;
            string comp = competition.Trim().Replace(" ", "");
            string div = division?.Trim().Replace(" ", "");
            if (string.Equals(comp, div, StringComparison.OrdinalIgnoreCase)) return true;
            if (comp.Equals("UCL", StringComparison.OrdinalIgnoreCase) || comp.Equals("UEL", StringComparison.OrdinalIgnoreCase)
                || comp.Equals("UECL", StringComparison.OrdinalIgnoreCase)) return false;
            foreach (var token in OgNonLeague)
                if (comp.Contains(token, StringComparison.OrdinalIgnoreCase)) return false;
            return true;
        }
        private static readonly string[] OgNonLeague = {
            "컵", "cup", "트로피", "trophy", "챔피언스리그", "championsleague", "유로파", "europa",
            "컨퍼런스리그", "conferenceleague", "플레이오프", "playoff", "play-off", "실드", "shield", "친선", "friendl"
        };

        private static Standing FindOther(Standing[] rows, int n, string team, long? id = null)
        {
            for (int i = 0; i < n; i++) {
                var r = rows[i];
                if (team == null ? r.Mine : id > 0 && r.Id > 0 ? id == r.Id :
                    string.Equals(r.Team, team, StringComparison.OrdinalIgnoreCase)) return r;
            }
            return default;
        }

        private string _ogDivision;
        private int _ogLeagueSize, _ogMyPlace, _ogTargetPlace;
        private int OtherTarget(Standing us, int n)
        {
            if (_ogDivision != us.Division || _ogLeagueSize != n || _ogMyPlace != us.Pos.GetValueOrDefault()) {
                _ogDivision = us.Division; _ogLeagueSize = n; _ogMyPlace = us.Pos.GetValueOrDefault();
                _ogTargetPlace = FindOtherTarget(us, n);
            }
            return _ogTargetPlace;
        }

        private static int FindOtherTarget(Standing us, int n)
        {
            if (!(us.Pos > 1 && us.Pos <= n) || string.IsNullOrWhiteSpace(us.Division)) return 0;
            string mine = LeagueRules.Zone(us.Division, n, us.Pos.Value);
            bool safety = mine == "down" || (mine == "playoff" && us.Pos > n / 2);
            if (!safety && (mine is "up" or "playoff")) return 0;
            for (int pos = us.Pos.Value - 1; pos > 0; --pos) {
                string zone = LeagueRules.Zone(us.Division, n, pos);
                if (safety) { if (zone != "down" && zone != "playoff") return pos; continue; }
                if (zone == mine || string.IsNullOrEmpty(zone)) continue;
                return zone is "champion" or "europe" or "europe2" or "europe3" ? pos : 0;
            }
            return 0;
        }

        private static bool Rival(Standing r, Standing us, int target) =>
            !r.Mine && !string.IsNullOrWhiteSpace(r.Team) &&
            ((r.Pos > 0 && us.Pos > 0 && Math.Abs((long)r.Pos.Value - us.Pos.Value) <= 3)
                || (r.Pts.HasValue && us.Pts.HasValue && Math.Abs((long)r.Pts.Value - us.Pts.Value) <= 6)
                || (target > 0 && r.Pos == target));

        private static bool OtherInRace(Fixture s, Standing[] rows, int n, Standing us, int target,
            out Standing h, out Standing a, out bool rh, out bool ra)
        {
            h = FindOther(rows, n, s.Home, s.HId); a = FindOther(rows, n, s.Away, s.AId);
            rh = ra = false;
            if (string.IsNullOrWhiteSpace(s.Home) || string.IsNullOrWhiteSpace(s.Away)
                || string.IsNullOrWhiteSpace(h.Team) || string.IsNullOrWhiteSpace(a.Team)
                || h.Mine || a.Mine || h.Team == a.Team || (h.Id > 0 && h.Id == a.Id)) return false;
            rh = Rival(h, us, target); ra = Rival(a, us, target);
            return rh || ra;
        }

        private void RemoveOtherFlash(int k)
        {
            if (k < _ogShown) CloseOther();
            else _ogQueue.RemoveAt(k);
        }

        private static int OtherRank(Standing[] table, int n, Standing us)
        {
            if (!us.Pts.HasValue || !us.Gd.HasValue) return 0;
            int rank = 1;
            for (int i = 0; i < n; i++) {
                var r = table[i]; if (r.Mine) continue;
                if (!r.Pts.HasValue || !r.Gd.HasValue || (r.Pts == us.Pts && r.Gd == us.Gd)) return 0;
                if (r.Pts > us.Pts || (r.Pts == us.Pts && r.Gd > us.Gd)) rank++;
            }
            return rank == us.Pos ? rank : 0;
        }

        private static string OtherZone(Standing prev, Standing next, int teams)
        {
            if (prev.Pos == next.Pos || !(prev.Pos > 0 && next.Pos > 0)) return "";
            string before = LeagueRules.Zone(next.Division, teams, prev.Pos.Value), after = LeagueRules.Zone(next.Division, teams, next.Pos.Value);
            if (before == after) return "";
            return after switch { "champion" => "선두", "europe" or "europe2" or "europe3" => "대륙 대회권", "up" => "승격권", "playoff" => "PO권", "down" => "강등권", _ => before == "down" ? "강등권 탈출" : "" };
        }

        private void PollOther(DateTime now, string competition)
        {
            int n = LiveMatch.CopyLiveTable(_ogTable), count = LiveMatch.CopyLiveScores(_ogScores);
            var us = FindOther(_ogTable, n, null); var prev = FindOther(_ogBefore, _ogTeams, null);
            if (string.IsNullOrWhiteSpace(us.Team) || !OtherLeagueMatch(competition, us.Division)) {
                if (_ogShown > 0) CloseOther();
                _ogQueue.Clear(); _ogCount = _ogTeams = 0; return;
            }
            int target = _ogQueue.Count > 0 ? OtherTarget(us, n) : -1;
            for (int k = _ogQueue.Count - 1; k >= 0; --k)
                if (!OtherInRace(_ogQueue[k].Score, _ogTable, n, us, target, out _, out _, out _, out _))
                    RemoveOtherFlash(k);
            for (int i = 0; i < count; i++) {
                var s = _ogScores[i]; int j = 0;
                while (j < _ogCount && (_ogLast[j].Home != s.Home || _ogLast[j].Away != s.Away)) j++;
                if (j == _ogCount) continue;
                var b = _ogLast[j];
                if (s.H < b.H || s.A < b.A) {
                    for (int k = _ogQueue.Count - 1; k >= 0; k--) {
                        var v = _ogQueue[k].Score;
                        if (v.Home != s.Home || v.Away != s.Away || (v.H <= s.H && v.A <= s.A)) continue;
                        RemoveOtherFlash(k);
                    }
                    continue;
                }
                if (s.H == b.H && s.A == b.A) continue;
                if (target < 0) target = OtherTarget(us, n);
                if (!OtherInRace(s, _ogTable, n, us, target, out var h, out var a, out var rh, out var ra)) continue;
                var ph = FindOther(_ogBefore, _ogTeams, s.Home, s.HId); var pa = FindOther(_ogBefore, _ogTeams, s.Away, s.AId);
                bool preferHome = rh && (!ra || s.H > b.H);
                var r = preferHome ? h : a;
                string rank = "", zone = "";
                if (n == _ogTeams && prev.Team == us.Team) {
                    int from = OtherRank(_ogBefore, n, prev), to = OtherRank(_ogTable, n, us);
                    if (from > 0 && to > 0 && from != to && ((ph.Pos < from) != (h.Pos < to) || (pa.Pos < from) != (a.Pos < to)))
                        rank = $"우리 {from}위 → {to}위";
                    zone = preferHome ? OtherZone(ph, h, n) : OtherZone(pa, a, n);
                }
                string race = r.Pos > 0 ? $"{r.Pos}위" : "승점 경쟁";
                if (r.Pts.HasValue && us.Pts.HasValue) {
                    if (r.Pts == us.Pts) race = r.Pos > 0 ? $"승점 동률 {r.Pos}위 경쟁" : "승점 동률";
                    else race += $" · 승점 차 {r.Pts - us.Pts:+0;-0;0}";
                }
                _ogQueue.Add(new Flash(s, now, s.H > b.H, s.A > b.A, preferHome, rank, zone, race));
            }
            _ogCount = count; _ogTeams = n;
            (_ogLast, _ogScores) = (_ogScores, _ogLast); (_ogBefore, _ogTable) = (_ogTable, _ogBefore);
        }

        private void BuildOtherQueued()
        {
            if (_ogBroken || !_othergoalOn || _ogShown == 0 || _ogQueue.Count == 0 || OtherBlockedByScorer || (_ogDirty && _ogHeld)) return;
            try {
                using var buildTime = InFmPerf.Enabled ? new InFmPerf.Timer(PerfPart.OtherGoal, true) : default;
                if (!_ogReady) {
                    if (_ogObject == null && !PrepareInFmDocument("othergoal")) return;
                    _ogSteps ??= BuildOtherSteps();
                    _ogReady = BuildSlice(ref _ogSteps, "othergoal", nameof(BuildOtherSteps), ref _ogBuildMs);
                    return;
                }
                if (_ogDirty) RenderOther();
                else UploadOtherCrest();
            }
            catch (Exception e) { FailOther(e); }
        }

        private static Color OgRgb(int c) => new((c >> 16) / 255f, ((c >> 8) & 255) / 255f, (c & 255) / 255f);

        private void RefreshOtherLook()
        {
            if (_ogBox == null || _ogFold == null) return;
            var look = PieceLook("other");
            bool stock = PieceStock("other");
            var ink = stock ? OgRgb(0xf8fbff) : look.Text;
            _ogBox.style.backgroundColor = new StyleColor(stock ? OgRgb(0x0b182b) : look.Bg);
            _ogBox.style.borderLeftColor = new StyleColor(OgRgb(0x60e5c1));
            _ogLabels[0].style.backgroundColor = new StyleColor(OgRgb(0x163b41));
            _ogLabels[0].style.color = new StyleColor(OgRgb(0x78eacf));
            _ogLabels[1].style.color = new StyleColor(stock ? OgRgb(0xc2d5e7) : look.Dim);
            _ogLabels[4].style.color = _ogLabels[7].style.color = _ogFold.style.color = new StyleColor(ink);
            for (int i = 0; i < 2; ++i) {
                bool scored = _ogScored >= 0 && (_ogScored & (1 << i)) != 0;
                _ogLabels[2 + i].style.color = new StyleColor(scored ? (stock ? OgRgb(0x78eacf) : look.Accent) : ink);
                _ogCrestChips[i].style.backgroundColor = new StyleColor(stock ? OgRgb(0x163b41) : look.Head);
                _ogLabels[5 + i].style.color = new StyleColor(look.Id == "b" ? look.HeadText : ink);
            }
        }

        // The two chevrons, hexagon and three bars from the 48 × 50 away-ground mark.
        // Bake once per document, with a single interop upload. No texture work on bind/resize.
        private void BakeOtherSignal()
        {
            const int w = 96, h = 100;
            try {
                var pixels = new Color32[w * h];
                for (int j = 0; j < h; ++j) {
                    float y = (j + .5f) * .5f;
                    for (int i = 0; i < w; ++i) {
                        float x = (i + .5f) * .5f, d = Math.Abs(x - 24f);
                        int rgb;
                        if ((d >= 8 && d <= 20 && Math.Abs(y - (.6f * d - 2.4f)) < 1.6f)
                            || (Math.Abs(d - 19) < 1.5f && y >= 9 && y < 15)) rgb = 0x61e9c6;
                        else if (d > 20 || Math.Abs(y - 28) > 21 - .55f * d) continue;
                        else if (d > 11 || Math.Abs(y - 28) > 13 - .60f * d) rgb = 0x163d49;
                        else if ((d < 1.5f && y >= 21 && y < 34) || (Math.Abs(d - 6) < 1.5f && y >= 24 && y < 30)) rgb = 0x0a2d36;
                        else rgb = 0x62eaca;
                        pixels[(h - 1 - j) * w + i] = new Color32 {
                            r = (byte)(rgb >> 16), g = (byte)((rgb >> 8) & 255), b = (byte)(rgb & 255), a = 255
                        };
                    }
                }
                _ogSignalTex = new Texture2D(w, h, TextureFormat.RGBA32, false);
                _ogSignalTex.hideFlags = HideFlags.HideAndDontSave;
                _ogSignalTex.wrapMode = TextureWrapMode.Clamp;
                _ogSignalTex.filterMode = FilterMode.Bilinear;
                _ogSignalTex.SetPixels32(pixels);
                _ogSignalTex.Apply(false, true);
                _ogSignal.style.backgroundImage = new StyleBackground(_ogSignalTex);
                _ogHasSignal = true;
            }
            catch (Exception) { _ogHasSignal = false; } // Keep the text and mint rail on unsupported interop builds.
        }

        private IEnumerator<(string Piece, string Op)> BuildOtherSteps()
        {
            var (host, root, _) = CreateDocument(OwnName + "InFmOther", 2.7f, out var own);
            _ogObject = host; _ogSettings = own; root.pickingMode = PickingMode.Ignore;
            float k = PpPx(1f), floor = 11.5f / PpPanelScale();
            var box = _ogBox = MakeFtCol();
            var holder = _ogHolder = MakeFtCol();
            holder.style.position = Position.Absolute;
            holder.style.top = PpPx(78f);
            holder.style.width = box.style.width = OgCardWidth;
            box.style.height = _ogHeight = OgCardHeight;
            box.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
            SetHtDisplay(holder, false);
            root.Add(holder); holder.Add(box);
            yield return ("othergoal", "CreateDocument");

            Label TextLine(float size)
            {
                var label = GoalLabel("", Mathf.Max(size * k, floor), Color.white, true);
                label.style.minWidth = 0f;
                label.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
                label.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleLeft);
                return label;
            }

            var body = _ogBody = MakeHtRow();
            body.style.flexShrink = 0f; box.Add(body);
            _ogSignal = MakeFtCol(); _ogSignal.style.flexShrink = 0f;
            body.Add(_ogSignal);
            BakeOtherSignal();
            yield return ("othergoal", "BuildSignal");

            var copy = MakeFtCol();
            copy.style.minWidth = 0f;
            copy.style.flexGrow = copy.style.flexShrink = 1f;
            copy.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            body.Add(copy);
            var title = _ogTitle = MakeHtRow();
            title.style.minWidth = 0f;
            title.style.flexShrink = 0f;
            copy.Add(title);
            _ogLabels[1] = TextLine(18f);
            copy.Add(_ogLabels[1]);
            // Compact shows the tracked club first. At wide sizes restore the complete
            // fixture in original home/away order, including both cached club crests.
            _ogLabels[7] = TextLine(21f);
            _ogLabels[7].style.flexShrink = 1f;
            title.Add(_ogLabels[7]);
            _ogLabels[4] = TextLine(26f);
            _ogLabels[4].style.flexShrink = 0f;
            yield return ("othergoal", "BuildClubs");

            for (int i = 0; i < 2; ++i) {
                var crest = _ogBadges[i] = MakeFtCol();
                crest.style.flexShrink = 0f;
                crest.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                crest.style.alignItems = new StyleEnum<Align>(Align.Center);
                var img = _ogCrests[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                SetHtDisplay(img, false);
                crest.Add(img);
                var chip = _ogCrestChips[i] = MakeFtCol();
                chip.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                chip.style.alignItems = new StyleEnum<Align>(Align.Center);
                _ogLabels[5 + i] = TextLine(18f);
                _ogLabels[5 + i].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                chip.Add(_ogLabels[5 + i]);
                crest.Add(chip);
                var club = _ogLabels[2 + i] = TextLine(20f);
                club.style.flexShrink = 1f;
                if (i == 0) { title.Add(crest); title.Add(club); title.Add(_ogLabels[4]); }
                else { title.Add(club); title.Add(crest); }
                yield return ("othergoal", "BuildBadge");
            }
            var minute = _ogLabels[0] = TextLine(20f);
            minute.style.flexShrink = 0f;
            minute.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            title.Add(minute);
            _ogFold = TextLine(18f);
            _ogFold.style.height = 32f * k; _ogFold.style.marginLeft = 10f * k;
            _ogFold.style.marginRight = Mathf.Max(65f * k, 55f / PpPanelScale());
            box.Add(_ogFold);
            var header = MakeHtRow();
            header.style.position = Position.Absolute;
            header.style.top = header.style.left = header.style.right = 0f;
            header.style.height = Mathf.Max(24f * k, 20f / PpPanelScale());
            header.style.paddingRight = 3f * k;
            header.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd);
            box.Add(header);
            _ogClose = CloseOther;
            yield return ("othergoal", "BuildHeader");
            RefreshOtherLook();
            _mvOther.AttachHeader(this, header, holder, box, PieceLook("other"), false, 1588f, 78f, OgCardWidth, FoldOther);
            _mvOther.BindReflow(OgCardWidth, OgCardHeight, ReflowOther);
        }

        private void ReflowOther(float width, float height)
        {
            if (_ogBox == null || _ogFold == null) return;
            _ogWidth = width; _ogHeight = height;
            float k = Mathf.Min(width / 314f, height / 86f);
            float floor = 11.5f / PpPanelScale();
            bool wide = _ogWide = width >= PpPx(440f) && width >= 392f * k;
            _ogHolder.style.width = _ogBox.style.width = width;
            _ogBox.style.borderLeftWidth = 5f * k;
            Round(_ogBox, 9f * k);
            _ogBody.style.height = height;
            _ogBody.style.paddingLeft = _ogBody.style.paddingRight = 14f * k;
            _ogSignal.style.width = 45f * k; _ogSignal.style.height = 49f * k;
            _ogSignal.style.marginRight = 12f * k;
            SetHtDisplay(_ogSignal, !wide && _ogHasSignal && width >= floor * 16f);
            _ogTitle.style.height = Mathf.Max(30f * k, floor * 1.4f);
            _ogTitle.style.marginBottom = Mathf.Max(0f, height - 54f * k) * .10f;
            _ogLabels[0].style.height = Mathf.Max(26f * k, floor * 1.3f);
            _ogLabels[0].style.paddingLeft = _ogLabels[0].style.paddingRight = 7f * k;
            _ogLabels[0].style.marginLeft = 10f * k;
            Round(_ogLabels[0], 3f * k);
            _ogLabels[1].style.height = Mathf.Max(24f * k, floor * 1.3f);
            _ogLabels[4].style.marginLeft = 10f * k;
            _ogLabels[4].style.marginRight = wide ? 10f * k : 0f;
            SetHtDisplay(_ogLabels[7], !wide);
            for (int i = 0; i < 2; ++i) {
                var crest = _ogBadges[i];
                SetHtDisplay(crest, wide); SetHtDisplay(_ogLabels[2 + i], wide);
                crest.style.width = crest.style.height = 28f * k;
                if (i == 0) crest.style.marginRight = 7f * k; else crest.style.marginLeft = 7f * k;
                _ogCrests[i].style.width = _ogCrests[i].style.height = 26f * k;
                _ogCrestChips[i].style.width = _ogCrestChips[i].style.height = 28f * k;
                Round(_ogCrestChips[i], 14f * k);
            }
            for (int i = 0; i < _ogLabels.Length; ++i) {
                float px = i switch { 4 => 26f, 7 => 21f, 0 or 2 or 3 => 20f, _ => 18f };
                _ogLabels[i].style.fontSize = Mathf.Max(floor, px * k);
            }
            SetOtherText(4, wide ? _ogFixtureScore : _ogRivalScore);
            FoldOther(_mvOther.Folded);
            PlaceOther();
        }

        private void PlaceOther()
        {
            if (_mvOther.HasCustomPos) return;
            float screen = Screen.width / PpPanelScale();
            float right = PpPx(18f);
            var tr = _ipSlots[1];
            if (_infoVisible && _infoPlace == "tr") right = Mathf.Max(right, InfoSideX + InfoW + PpPx(12f));
            if (tr?.Visible == true) right = Mathf.Max(right, _ipTrRight + (tr.FrameW > 0 ? tr.FrameW : PushCardW) + PpPx(12f));
            right = RightBesidePp(right, _ogWidth);
            _ogHolder.style.left = Mathf.Max(0f, screen - right - _ogWidth);
            _ogHolder.style.top = PpPx(78f);
        }

        private void FoldOther(bool fold)
        {
            _ogBox.style.height = fold ? PpPx(32f) : _ogHeight;
            SetHtDisplay(_ogBody, !fold); SetHtDisplay(_ogFold, fold);
        }

        private void SetOtherText(int i, string value)
        {
            value ??= "";
            if (_ogText[i] == value) return;
            _ogLabels[i].text = NoEmoji(value); _ogText[i] = value;
        }

        private void RenderOther()
        {
            PlaceOther();
            var q = _ogQueue[0]; var s = q.Score;
            string home = SideClub(s.Home), away = SideClub(s.Away);
            _ogFixtureScore = ScoreText(s.H) + "–" + ScoreText(s.A);
            _ogRivalScore = q.RivalHome ? _ogFixtureScore : ScoreText(s.A) + "–" + ScoreText(s.H);
            string badge = q.Rank != "" ? q.Rank : q.Zone != "" ? q.Zone : q.Race;
            SetOtherText(0, FirstMinuteNumber(s.Time) >= 0 ? CardMinute(s.Time) : "진행 중");
            SetOtherText(1, badge);
            SetOtherText(2, home); SetOtherText(3, away);
            SetOtherText(4, _ogWide ? _ogFixtureScore : _ogRivalScore);
            SetOtherText(7, q.RivalHome ? home : away);
            int scored = (q.Home ? 1 : 0) | (q.Away ? 2 : 0);
            if (_ogScored != scored) { _ogScored = scored; RefreshOtherLook(); }
            string folded = home + " " + _ogFixtureScore + " " + away;
            if (folded != _ogFoldText) { _ogFold.text = NoEmoji(folded); _ogFoldText = folded; }
            StartOtherCrests(s);
            _ogBox.style.opacity = _ogOpacity = 1f;
            SetHtDisplay(_ogHolder, true);
            _ogStart = DateTime.UtcNow; _ogDirty = false;
            Plugin.L.LogInfo($"In-FM othergoal: '{s.Home} {s.H}-{s.A} {s.Away}' (race: {q.Race})");
        }

        private void StartOtherCrests(Fixture s)
        {
            string key = $"{s.HId}|{s.Home}|{s.AId}|{s.Away}";
            if (_ogCrestKey == key) return;
            ReleaseOtherCrests();
            for (int i = 0; i < 2; ++i) {
                SetOtherText(5 + i, PpCrestLetter(i == 0 ? s.Home : s.Away));
                SetHtDisplay(_ogCrests[i], false); SetHtDisplay(_ogCrestChips[i], true);
            }
            try {
                var data = LiveHub.LastSeasonData;
                var art = data?.Artwork ?? _model?.Artwork ?? _lastShown?.Artwork;
                if (art == null) return;
                ArtworkImage FindLogo(long? raw, string team)
                {
                    uint? id = raw is long v && v > 0 && v <= uint.MaxValue ? (uint)v :
                        data != null && team != null && data.TeamIds.TryGetValue(team, out var tid) ? tid : null;
                    return id > 0 ? art.ClubLogo(id) : null;
                }
                var home = FindLogo(s.HId, s.Home); var away = FindLogo(s.AId, s.Away);
                if (home == null && away == null) return;
                Plugin.LoadArtworkDecoder();
                _ogDecode = Task.Run(() => (DecodeOtherCrest(home), DecodeOtherCrest(away)));
                _ogCrestKey = key;
            }
            catch (Exception) { }
        }

        private static ArtworkPixels DecodeOtherCrest(ArtworkImage image)
        {
            if (image == null) return null;
            try {
                using (DiskWrites.Forbid(PanelRead.Reason))
                    return image.Bytes == null ? null : ArtworkPixels.Decode(image, 64);
            }
            catch (Exception) { return null; }
        }

        private void UploadOtherCrest()
        {
            var done = _ogDecode;
            if (done == null || !done.IsCompleted) return;
            if (done.IsCanceled || done.IsFaulted) { _ogDecode = null; return; }
            int i = _ogUpload++;
            if (_ogUpload == 2) _ogDecode = null;
            var pixels = i == 0 ? done.Result.Home : done.Result.Away;
            if (pixels == null) return;
            try {
                var tex = _ogTex[i] = UploadPicture(null, pixels, new InvalidDataException("othergoal-crest"));
                if (tex == null) return;
                SetPicture(_ogCrests[i], tex);
                SetHtDisplay(_ogCrests[i], true); SetHtDisplay(_ogCrestChips[i], false);
            }
            catch (Exception) { }
        }

        private void ReleaseOtherCrests()
        {
            _ogCrestKey = null; _ogDecode = null; _ogUpload = 0;
            for (int i = 0; i < _ogTex.Length; ++i) {
                try { if (_ogTex[i] != null) UnityEngine.Object.Destroy(_ogTex[i]); } catch (Exception) { }
                _ogTex[i] = null;
            }
        }

        private void CloseOther()
        {
            if (_ogShown > 0) _ogQueue.RemoveRange(0, _ogShown);
            _ogShown = 0; _ogDirty = false; _ogPaused = default; _mvOther.ClearHot();
            if (_ogHolder != null) SetHtDisplay(_ogHolder, false);
        }

        private void DestroyOtherView()
        {
            _mvOther.Detach();
            if (_ogBox != null) _hovSets.RemoveAll(h => ReferenceEquals(h.Box, _ogBox));
            _ogSteps?.Dispose(); _ogSteps = null; _ogBuildMs = 0;
            _ogReady = false; _ogDirty = _ogShown > 0; _ogPaused = default;
            ReleaseOtherCrests();
            try { if (_ogObject != null) UnityEngine.Object.Destroy(_ogObject); } catch (Exception) { }
            try { if (_ogSettings != null) UnityEngine.Object.Destroy(_ogSettings); } catch (Exception) { }
            _ogObject = null; _ogSettings = null; _ogBox = _ogHolder = _ogBody = null;
            try { if (_ogSignalTex != null) UnityEngine.Object.Destroy(_ogSignalTex); } catch (Exception) { }
            _ogSignalTex = null; _ogHasSignal = _ogWide = false; _ogTitle = _ogSignal = null;
            _ogFold = null; _ogFoldText = _ogFixtureScore = _ogRivalScore = null; _ogScored = -1;
            Array.Clear(_ogBadges, 0, _ogBadges.Length);
            Array.Clear(_ogLabels, 0, _ogLabels.Length);
            Array.Clear(_ogText, 0, _ogText.Length);
            Array.Clear(_ogCrests, 0, _ogCrests.Length);
            Array.Clear(_ogCrestChips, 0, _ogCrestChips.Length);
        }

        private void ResetOther()
        {
            _ogKey = _ogHome = _ogAway = null; _ogStart = _ogPoll = default;
            _ogCount = _ogTeams = _ogShown = 0; _ogQueue.Clear(); DestroyOtherView();
        }

        private void FailOther(Exception e)
        {
            _ogBroken = true; ResetOther();
            try { Plugin.L.LogWarning("In-FM othergoal off for this session: " + e.Message); } catch (Exception) { }
        }
    }
}

