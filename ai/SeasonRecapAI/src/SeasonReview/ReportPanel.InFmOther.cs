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
        private readonly record struct Flash(Fixture Score, DateTime At, bool Home, bool Away, string Rank, string Zone, string Race);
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

        // Web .gt story card. All dimensions below are 1080p CSS pixels.
        private const double OgDuration = 6d, OgFade = .4d;
        private static float OgCardWidth => 480f / InFmTextK();
        private VisualElement _ogHolder, _ogBox, _ogBody;
        private Label _ogFold;
        private readonly Label[] _ogLabels = new Label[7];
        private readonly string[] _ogText = new string[7];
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
        private bool OtherBlockedByScorer => IsInFmScorerShowing && _scorerPlace == "tc" && !_mvOther.HasCustomPos;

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
                if (r.Pts.HasValue && us.Pts.HasValue) race += $" · 승점 차 {r.Pts - us.Pts:+0;-0;0}";
                _ogQueue.Add(new Flash(s, now, s.H > b.H, s.A > b.A, rank, zone, race));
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

        private static readonly Color OgInk = new Color(242f / 255f, 244f / 255f, 247f / 255f, 1f);
        private static readonly Color OgQuiet = new Color(176f / 255f, 182f / 255f, 192f / 255f, 1f);
        private static readonly Color OgGold = new Color(242f / 255f, 177f / 255f, 52f / 255f, 1f);

        private Label _ogTagName, _ogVs;
        private VisualElement _ogTag, _ogStats;

        private void RefreshOtherLook()
        {
            if (_ogBox == null || _ogFold == null) return;
            float k = 1f / InFmTextK();
            var look = PieceLook("other");
            var edge = look.ResolveClubEdge(TryGetOurClubColor());
            bool stock = PieceStock("other"), broadcast = look.Id == "bcast";
            var line = stock ? new Color(1f, 1f, 1f, .10f) : look.Border;
            var ink = stock ? OgInk : look.Text;
            var accent = stock ? OgGold : look.Accent;
            var tag = stock ? EnsureContrast(Color.Lerp(edge, Color.black, .25f), Color.white, 4.5f, true)
                            : broadcast ? edge : look.Head;
            var tagInk = stock ? Color.white : broadcast ? (RelLum(edge) >= .179f ? Color.black : Color.white) : ink;
            var tagTime = stock ? EnsureContrast(Color.Lerp(tag, Color.white, .80f), tag, 4.5f, false)
                                : broadcast ? tagInk : accent;
            _ogBox.style.backgroundColor = new StyleColor(stock ? new Color(18f / 255f, 20f / 255f, 24f / 255f, .95f) : look.Bg);
            _ogBox.style.borderTopWidth = new StyleFloat((broadcast ? 3f : 1f) * k);
            _ogBox.style.borderTopColor = new StyleColor(broadcast ? accent : line);
            _ogBox.style.borderRightColor = _ogBox.style.borderBottomColor = new StyleColor(line);
            _ogBox.style.borderLeftColor = new StyleColor(edge);
            Round(_ogBox, (stock ? 4f : look.Radius) * k);
            _ogTag.style.backgroundColor = new StyleColor(tag);
            _ogTagName.style.color = new StyleColor(tagInk);
            _ogLabels[0].style.color = new StyleColor(tagTime);
            _ogVs.style.color = _ogLabels[1].style.color = new StyleColor(stock ? OgQuiet : look.Dim);
            _ogStats.style.borderLeftColor = new StyleColor(line);
            _ogStats.style.backgroundColor = new StyleColor(stock ? new Color(1f, 1f, 1f, .035f) : look.Cell);
            _ogFold.style.color = new StyleColor(ink);
            _ogLabels[4].style.color = new StyleColor(accent);
            var ring = stock ? new Color(1f, 1f, 1f, .12f) : look.Border;
            for (int i = 0; i < 2; ++i) {
                var chip = _ogCrestChips[i];
                chip.style.backgroundColor = new StyleColor(stock ? new Color(1f, 1f, 1f, .07f) : look.Head);
                chip.style.borderTopColor = chip.style.borderRightColor = chip.style.borderBottomColor = chip.style.borderLeftColor = new StyleColor(ring);
                _ogLabels[5 + i].style.color = new StyleColor(ink);
                _ogLabels[2 + i].style.color = new StyleColor(_ogScored >= 0 && (_ogScored & (1 << i)) != 0 ? accent : ink);
            }
        }

        private IEnumerator<(string Piece, string Op)> BuildOtherSteps()
        {
            var (host, root, _) = CreateDocument(OwnName + "InFmOther", 2.7f, out var own);
            _ogObject = host; _ogSettings = own; root.pickingMode = PickingMode.Ignore;
            float k = 1f / InFmTextK(), floor = 11.5f / PpPanelScale();
            var box = _ogBox = MakeFtCol();
            var holder = _ogHolder = MakeFtCol();
            holder.style.position = Position.Absolute; holder.style.top = 168f * k;
            holder.style.width = OgCardWidth;
            SetHtDisplay(holder, false);
            root.Add(holder); holder.Add(box);
            yield return ("othergoal", "CreateDocument");

            Label TextLine(string text, float size, Color ink)
            {
                var label = GoalLabel(text, Mathf.Max(size * k, floor), ink, true);
                label.style.minWidth = 0f;
                label.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
                return label;
            }
            var look = PieceLook("other");
            box.style.width = OgCardWidth; box.style.height = 64f * k;
            box.style.backgroundColor = new StyleColor(look.Bg);
            box.style.borderTopWidth = box.style.borderRightWidth = box.style.borderBottomWidth = new StyleFloat(k);
            box.style.borderTopColor = box.style.borderRightColor = box.style.borderBottomColor = new StyleColor(look.Border);
            box.style.borderLeftWidth = 4f * k;
            box.style.borderLeftColor = new StyleColor(look.ResolveClubEdge(TryGetOurClubColor()));
            box.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden); Round(box, look.Radius * k);
            var body = _ogBody = MakeHtRow();
            body.style.height = 62f * k; body.style.flexShrink = 0f; box.Add(body);

            var tab = _ogTag = MakeFtCol();
            tab.style.width = 84f * k; tab.style.height = 64f * k; tab.style.flexShrink = 0f;
            tab.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            tab.style.backgroundColor = new StyleColor(look.Head);
            tab.style.paddingLeft = (floor > 14f * k ? 6f : 10f) * k;
            tab.style.paddingRight = (floor > 14f * k ? 4f : 8f) * k;
            _ogLabels[0] = TextLine("", 11.5f, look.Accent);
            _ogLabels[0].style.marginBottom = 2.5f * k;
            tab.Add(_ogLabels[0]); tab.Add(_ogTagName = TextLine("타구장 골", 13.5f, look.Text)); body.Add(tab);
            yield return ("othergoal", "BuildTag");

            var mid = MakeFtCol();
            mid.style.width = 274f * k; mid.style.height = 64f * k; mid.style.flexShrink = 0f;
            mid.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            Pad(mid, 12f * k, 7f * k);
            _ogLabels[1] = TextLine("", 11.5f, look.Dim);
            _ogLabels[1].style.marginBottom = 3.5f * k;
            mid.Add(_ogLabels[1]);
            var clubs = MakeHtRow();
            clubs.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ogLabels[2] = TextLine("", 15f, look.Text);
            _ogLabels[3] = TextLine("", 15f, look.Text);
            _ogLabels[2].style.flexShrink = _ogLabels[3].style.flexShrink = 1f;
            var vs = _ogVs = TextLine("vs", 12f, look.Dim);
            vs.style.flexShrink = 0f; vs.style.marginLeft = vs.style.marginRight = 8f * k;
            clubs.Add(_ogLabels[2]); clubs.Add(vs); clubs.Add(_ogLabels[3]);
            mid.Add(clubs); body.Add(mid);
            yield return ("othergoal", "BuildClubs");

            var slot = _ogStats = MakeHtRow();
            slot.style.width = 117f * k; slot.style.height = 64f * k; slot.style.flexShrink = 0f;
            slot.style.borderLeftWidth = 1f * k; slot.style.borderLeftColor = new StyleColor(look.Border);
            slot.style.backgroundColor = new StyleColor(look.Cell);
            slot.style.alignItems = new StyleEnum<Align>(Align.Center);
            slot.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            body.Add(slot);
            for (int i = 0; i < 2; ++i) {
                var crest = MakeFtCol();
                crest.style.width = crest.style.height = 28f * k; crest.style.flexShrink = 0f;
                crest.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                crest.style.alignItems = new StyleEnum<Align>(Align.Center);

                var img = _ogCrests[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                img.style.width = img.style.height = 26f * k; SetHtDisplay(img, false);
                crest.Add(img);

                var chip = _ogCrestChips[i] = MakeFtCol();
                chip.style.width = chip.style.height = 28f * k;
                chip.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                chip.style.alignItems = new StyleEnum<Align>(Align.Center);
                chip.style.backgroundColor = new StyleColor(look.Head);
                chip.style.borderTopWidth = chip.style.borderRightWidth = chip.style.borderBottomWidth = chip.style.borderLeftWidth = k;
                chip.style.borderTopColor = chip.style.borderRightColor = chip.style.borderBottomColor = chip.style.borderLeftColor = new StyleColor(look.Border);
                Round(chip, 14f * k);
                _ogLabels[5 + i] = TextLine("", 13f, look.Text);
                _ogLabels[5 + i].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                chip.Add(_ogLabels[5 + i]);
                crest.Add(chip);
                slot.Add(crest);
                if (i == 0) {
                    _ogLabels[4] = TextLine("", 19f, look.Accent);
                    _ogLabels[4].style.minWidth = 48f * k;
                    _ogLabels[4].style.marginLeft = _ogLabels[4].style.marginRight = 3f * k;
                    _ogLabels[4].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                    slot.Add(_ogLabels[4]);
                }
                yield return ("othergoal", "BuildBadge");
            }
            _ogFold = TextLine("", 13.5f, look.Text);
            _ogFold.style.height = 32f * k; _ogFold.style.marginLeft = 10f * k;
            _ogFold.style.marginRight = Mathf.Max(65f * k, 55f / PpPanelScale());
            _ogFold.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleLeft);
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
            _mvOther.AttachHeader(this, header, holder, box, PieceLook("other"), false, CentreX(OgCardWidth), 168f, OgCardWidth, FoldOther);
        }

        private void FoldOther(bool fold)
        {
            _ogBox.style.height = (fold ? 32f : 64f) / InFmTextK();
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
            if (!_mvOther.HasCustomPos) {
                float w = Screen.width / PpPanelScale(), cardW = OgCardWidth;
                bool busy = (IsInFmGoalShowing && _igPlace == "tc") || (IsInFmScorerShowing && _scorerPlace == "tc")
                    || (_infoVisible && _infoPlace == "tc") || _ipSlots[0]?.Visible == true;
                _ogHolder.style.left = w - RightBesidePp(busy ? w - (cardW + 24f) : (w - cardW) / 2f, cardW) - cardW;
            }
            var q = _ogQueue[0]; var s = q.Score;
            string home = ShortClub(s.Home), away = ShortClub(s.Away);
            string score = ScoreText(s.H) + "–" + ScoreText(s.A);
            string badge = q.Rank != "" ? q.Rank : q.Zone != "" ? q.Zone : q.Race;
            SetOtherText(0, FirstMinuteNumber(s.Time) >= 0 ? FormatMinute(s.Time) : "LIVE");
            SetOtherText(1, "순위 경쟁 · " + badge);
            SetOtherText(2, home); SetOtherText(3, away); SetOtherText(4, score);
            int scored = (q.Home ? 1 : 0) | (q.Away ? 2 : 0);
            if (_ogScored != scored) {
                var look = PieceLook("other");
                var ink = PieceStock("other") ? OgInk : look.Text;
                var accent = PieceStock("other") ? OgGold : look.Accent;
                _ogLabels[2].style.color = new StyleColor(q.Home ? accent : ink);
                _ogLabels[3].style.color = new StyleColor(q.Away ? accent : ink);
                _ogScored = scored;
            }
            string folded = "타구장 골  ·  " + home + " " + score + " " + away;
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
            _ogSteps?.Dispose(); _ogSteps = null; _ogBuildMs = 0;
            _ogReady = false; _ogDirty = _ogShown > 0; _ogPaused = default;
            ReleaseOtherCrests();
            try { if (_ogObject != null) UnityEngine.Object.Destroy(_ogObject); } catch (Exception) { }
            try { if (_ogSettings != null) UnityEngine.Object.Destroy(_ogSettings); } catch (Exception) { }
            _ogObject = null; _ogSettings = null; _ogBox = _ogHolder = _ogBody = null;
            _ogTag = _ogStats = null; _ogTagName = _ogVs = _ogFold = null; _ogFoldText = null; _ogScored = -1;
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

