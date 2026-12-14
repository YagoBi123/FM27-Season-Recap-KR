using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-lineup-v1 (LAB, default OFF): broadcast pre-match line-up &amp; formation card (top-right beside pp).
    /// Shown from pre-match / kick-off through 20 s into the match, then auto-folds to its header row.
    /// Uses <see cref="LiveHub.PosByName"/> (position, never shirt numbers), <c>_scorerFaces</c>, H2H in memory, and up to 7 bench names.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const float LuWidth = 476f, LuPitchH = 232f, LuTopY = 106f, LuRightX = 24f;
        private static float LuCardW => Mathf.Max(LuWidth, (12f / PpPanelScale()) * 29.8f);
        private static float LuPitchHeightNow => (12f / PpPanelScale()) > 16f ? 268f : LuPitchH;
        private const double LuAutoFoldSeconds = 20.0;

        private GameObject _luObject;
        private PanelSettings _luSettings;
        private VisualElement _luHolder, _luCard, _luTopBand, _luBody, _luPitch, _luH2hRow, _luBenchRow;
        private VisualElement _luOurFaceBox, _luOurFace, _luOppFaceBox, _luOppFace;
        private Label _luTitle, _luMeta, _luShapeTag, _luOurInit, _luOurWatchName, _luOurWatchStat, _luOppInit, _luOppWatchName, _luOppWatchStat, _luH2hLbl, _luBenchLbl;
        private readonly VisualElement[] _luNodes = new VisualElement[11], _luDots = new VisualElement[11];
        private readonly Label[] _luNodePos = new Label[11], _luNodeName = new Label[11];
        private readonly List<object> _luPaintCbs = new();

        private bool _luDone;
        private bool _lineupOn, _luBroken, _luVisible, _luAutoFolded, _luBuiltForMatch;
        private int _luErrCount;
        private string _luMatchKey, _luDataSig, _luErrMatch;
        private float _luAppliedRight = -1f;
        private DateTime _luNextLook = DateTime.MinValue, _luShownAt = DateTime.MinValue, _luLogAt = DateTime.MinValue, _luRetryAt = DateTime.MinValue;
        private long _luTicks, _luTicksMax, _luFrames, _luUpdates, _luShownFrames;
        private double _luCreateMs = -1;

        private void TickInFmLineup()
        {
            var now = DateTime.UtcNow;
            if (!_lineupOn) { if (_luObject != null) HideInFmLineup("off"); return; }
            if (!CanRunInFmPiece("lineup", now, ref _luBroken, ref _luErrMatch, ref _luErrCount, ref _luRetryAt)) return;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _luFrames++;
                var m = LiveMatch.MatchNow;
                if (m == null || m.replay == "True")
                {
                    if (_luObject != null) HideInFmLineup("no live match");
                    _luMatchKey = _luDataSig = null; _luBuiltForMatch = _luAutoFolded = false;
                    return;
                }
                if (_open || IsHalfTimePeriod(m.period) || IsFullTimePeriod(m.period)) { SetLineupVisible(false); return; }

                string mk = (m.home ?? "") + "|" + (m.away ?? "");
                if (mk != _luMatchKey)
                {
                    _luMatchKey = mk; _luDataSig = null; _luShownAt = DateTime.MinValue; _luAutoFolded = _luBuiltForMatch = false; _luDone = false;
                    _mvLineup.Folded = false;
                }
                if (_mvLineup.IsClosed(mk) || _luDone) { SetLineupVisible(false); return; }

                int minNum = FirstMinuteNumber(m.time);
                if (!_luBuiltForMatch && minNum > 3) { SetLineupVisible(false); return; }

                if (_luObject == null) BuildInFmLineup();
                _mvLineup.Tick(this, mk, _luVisible, () => SetLineupVisible(false));
                if (_mvLineup.IsClosed(mk)) { SetLineupVisible(false); return; }

                if (!_mvLineup.HasSavedCustomPos())
                {
                    float wantR = RightBesidePp(LuRightX, LuCardW);
                    if (Math.Abs(wantR - _luAppliedRight) > 0.5f) { _luAppliedRight = wantR; _luHolder.style.right = new StyleLength(wantR); }
                }

                if (now >= _luNextLook)
                {
                    _luNextLook = now.AddMilliseconds(500);
                    RefreshInFmLineup(now, m);
                }

                if (_luVisible)
                {
                    if (!_luAutoFolded && _luShownAt != DateTime.MinValue && ((now - _luShownAt).TotalSeconds >= LuAutoFoldSeconds || minNum >= 2))
                    {
                        _luAutoFolded = true;
                        // lineup-end-v1 (jacob 20:35 '오른쪽 선발나오는거'): the folded 선발 header sat over the web chat for minutes; it now just goes
                        _luDone = true; SetLineupVisible(false); return;
                    }
                    if (_luAutoFolded && _mvLineup.Folded && minNum >= 5) { _luDone = true; SetLineupVisible(false); }
                    _luShownFrames++;
                }
            }
            catch (Exception e)
            {
                OnInFmPieceError("lineup", e, now, ref _luBroken, ref _luErrMatch, ref _luErrCount, ref _luRetryAt);
                HideInFmLineup("error");
            }
            finally
            {
                try
                {
                    long sp = Stopwatch.GetTimestamp() - t0;
                    if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.Lineup, sp);
                    _luTicks += sp;
                    if (sp > _luTicksMax) _luTicksMax = sp;
                    LogInFmLineupMinute(now);
                }
                catch (Exception) { }
            }
        }

        private void RefreshInFmLineup(DateTime now, LiveMatch.Detail m)
        {
            var ourMen = m.mineHome ? m.hMen : m.aMen;
            if (ourMen == null || ourMen.Count == 0) { SetLineupVisible(false); return; }

            var starters = new List<(string Name, string Pos, int Band, int Lane)>(11);
            for (int i = 0; i < ourMen.Count && starters.Count < 11; i++)
            {
                var p = ourMen[i];
                if (p == null || string.IsNullOrWhiteSpace(p.name) || (p.on is int onMin && onMin > 0)) continue;
                string pos = NormalizeShortPos(LiveHub.PosByName(p.name), starters.Count);
                ClassifyPosBand(pos, starters.Count, out int band, out int lane);
                starters.Add((p.name.Trim(), pos, band, lane));
            }
            if (starters.Count < 7) { SetLineupVisible(false); return; }

            string benchSig = m.mineHome ? (m.hBench?.Count ?? 0).ToString() : (m.aBench?.Count ?? 0).ToString();
            string sig = m.home + "|" + m.away + "|" + starters.Count + "|" + starters[0].Name + "|" + benchSig + "|" + _scorerFaces.Count;
            if (sig == _luDataSig) { SetLineupVisible(true); return; }
            _luDataSig = sig; _luBuiltForMatch = true;
            if (_luShownAt == DateTime.MinValue) _luShownAt = now;

            var look = _igLook;
            Color edge = look.ResolveClubEdge(TryGetOurClubColor()), oppEdge = OppClubRing(look);
            _luCard.style.borderLeftColor = new StyleColor(edge);
            if (_luTopBand != null) _luTopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.40f));

            string opp = m.mineHome ? m.away : m.home, ours = m.mineHome ? m.home : m.away;
            SetLuText(_luTitle, _weblookOn ? ShortClub(ours) : ShortClub(ours) + " 선발 명단");
            string comp = (m.comp ?? "").Trim(), stage = (m.stage ?? "").Trim(), ha = m.mineHome ? "홈" : "원정";
            string meta = (comp.Length > 0 ? comp + " · " : "") + (stage.Length > 0 ? stage + " · " : "") + ha + " vs " + ShortClub(opp);
            SetLuText(_luMeta, meta);

            var bands = new List<int>[5];
            for (int b = 0; b < 5; b++) bands[b] = new List<int>(6);
            for (int i = 0; i < starters.Count; i++) bands[starters[i].Band].Add(i);
            for (int b = 1; b < 5; b++) bands[b].Sort((a, c) => starters[a].Lane.CompareTo(starters[c].Lane));

            var shapeParts = new List<string>(4);
            for (int b = 1; b < 5; b++) if (bands[b].Count > 0) shapeParts.Add(ScoreText(bands[b].Count));
            SetLuText(_luShapeTag, shapeParts.Count >= 2 ? string.Join("-", shapeParts) : "선발 XI");

            var activeBands = new List<int>(5);
            for (int b = 0; b < 5; b++) if (bands[b].Count > 0) activeBands.Add(b);
            float minFs = 12f / PpPanelScale(), cardW = LuCardW, pitchW = cardW - (_weblookOn ? 29f : 33f), pitchH = LuPitchHeightNow;
            float yBot = pitchH - (minFs > 16f ? 50f : 43f), yTop = 8f;
            for (int i = 0; i < 11; i++) _luNodes[i].style.display = DisplayStyle.None;

            int placed = 0;
            for (int bi = 0; bi < activeBands.Count; bi++)
            {
                var rowList = bands[activeBands[bi]]; int cnt = rowList.Count;
                float t = activeBands.Count <= 1 ? 0.5f : bi / (float)(activeBands.Count - 1), y = Mathf.Round(yBot - t * (yBot - yTop));
                float pad = cnt <= 1 ? 0f : cnt == 2 ? 56f : cnt == 3 ? 18f : cnt == 4 ? 4f : 1f;
                float slotW = cnt <= 1 ? 132f : (pitchW - pad * 2f) / cnt, nodeW = Mathf.Clamp(slotW - 2f, 74f, 118f);
                for (int j = 0; j < cnt && placed < 11; j++, placed++)
                {
                    var st = starters[rowList[j]];
                    float xCenter = cnt <= 1 ? pitchW * 0.5f : pad + slotW * (j + 0.5f);
                    var node = _luNodes[placed];
                    node.style.display = DisplayStyle.Flex; node.style.width = new StyleLength(nodeW);
                    node.style.left = new StyleLength(Mathf.Clamp(xCenter - nodeW * 0.5f, 1f, pitchW - nodeW - 1f));
                    node.style.top = new StyleLength(y);
                    _luDots[placed].style.backgroundColor = new StyleColor(st.Band == 0 ? look.Accent : edge);
                    SetLuText(_luNodePos[placed], st.Pos);
                    SetLuText(_luNodeName[placed], ShortPitchName(st.Name));
                }
            }

            var (ourStar, ourLine) = PickOurWatchPlayer(starters);
            BindFtFace(_luOurFaceBox, _luOurFace, _luOurInit, ourStar, edge);
            SetLuText(_luOurWatchName, FtName(ourStar));
            SetLuText(_luOurWatchStat, ourLine);

            var (oppStar, oppLine) = LiveHub.OpponentWatchPlayer(opp, m.mineHome ? m.aMen : m.hMen);
            BindFtFace(_luOppFaceBox, _luOppFace, _luOppInit, oppStar, oppEdge);
            SetLuText(_luOppWatchName, FtName(oppStar));
            SetLuText(_luOppWatchStat, oppLine);

            string h2h = LiveHub.LastH2hLine(opp, m.date);
            _luH2hRow.style.display = h2h.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
            if (h2h.Length > 0) SetLuText(_luH2hLbl, h2h);

            var bench = m.mineHome ? m.hBench : m.aBench;
            var bNames = new List<string>(7);
            if (bench != null)
                for (int i = 0; i < bench.Count && bNames.Count < 7; i++)
                    if (!string.IsNullOrWhiteSpace(bench[i]?.name)) bNames.Add(ShortPitchName(bench[i].name));
            _luBenchRow.style.display = bNames.Count > 0 ? DisplayStyle.Flex : DisplayStyle.None;
            if (bNames.Count > 0) SetLuText(_luBenchLbl, "교체  " + string.Join(" · ", bNames));

            SetLineupVisible(true);
        }

        private static (string Name, string Line) PickOurWatchPlayer(List<(string Name, string Pos, int Band, int Lane)> starters)
        {
            string best = starters[starters.Count - 1].Name; int bestG = -1, bestA = -1; string bestPos = starters[starters.Count - 1].Pos;
            for (int i = 0; i < starters.Count; i++)
            {
                var ss = LiveHub.SeasonByName(starters[i].Name);
                int g = ss?.Goals ?? 0, a = ss?.Assists ?? 0;
                if (g > bestG || (g == bestG && a > bestA)) { bestG = g; bestA = a; best = starters[i].Name; bestPos = starters[i].Pos; }
            }
            string line = bestG > 0 ? bestPos + " · 시즌 " + ScoreText(bestG) + "골" + (bestA > 0 ? " " + ScoreText(bestA) + "도움" : "") : bestPos + " · 선발 키맨";
            return (best, line);
        }

        private static string NormalizeShortPos(string raw, int idx)
        {
            if (string.IsNullOrWhiteSpace(raw)) return idx == 0 ? "GK" : idx <= 4 ? "DF" : idx <= 8 ? "MF" : "FW";
            string p = raw.Trim().ToUpperInvariant();
            int comma = p.IndexOfAny(new[] { ',', '/', ' ' });
            if (comma > 0) p = p.Substring(0, comma);
            return p.Length > 4 ? p.Substring(0, 4) : p;
        }

        private static void ClassifyPosBand(string pos, int idx, out int band, out int lane)
        {
            lane = pos.EndsWith("L", StringComparison.Ordinal) ? 0 : pos.EndsWith("R", StringComparison.Ordinal) ? 2 : 1;
            if (idx == 0 || pos.StartsWith("GK", StringComparison.Ordinal)) { band = 0; return; }
            if (pos.StartsWith("D", StringComparison.Ordinal) && !pos.StartsWith("DM", StringComparison.Ordinal)) { band = 1; return; }
            if (pos.StartsWith("WB", StringComparison.Ordinal) || pos == "SW") { band = 1; return; }
            if (pos.StartsWith("DM", StringComparison.Ordinal) || pos.StartsWith("M", StringComparison.Ordinal)) { band = 2; return; }
            if (pos.StartsWith("AM", StringComparison.Ordinal) || pos == "LW" || pos == "RW") { band = 3; return; }
            if (pos.StartsWith("S", StringComparison.Ordinal) || pos.StartsWith("F", StringComparison.Ordinal) || pos == "CF") { band = 4; return; }
            band = idx <= 4 ? 1 : idx <= 8 ? 2 : 4;
        }

        private static string ShortPitchName(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return "";
            string s = raw.Trim(); int sp = s.LastIndexOf(' ');
            if (sp > 0 && sp < s.Length - 1) s = s.Substring(sp + 1).Trim();
            if (s.Length <= 13) return s;
            int hy = s.IndexOf('-');
            return hy > 0 && hy < s.Length - 1 ? s.Substring(0, 1) + ".-" + ShortPerson(s.Substring(hy + 1)) : FtName(raw);
        }

        private void BuildInFmLineup()
        {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFmLineup", 2.38f, out var own);
            _luObject = host; _luSettings = own; root.pickingMode = PickingMode.Ignore;
            _luPaintCbs.Clear();
            var look = _igLook; Color edge = look.ResolveClubEdge(TryGetOurClubColor()), oppEdge = OppClubRing(look);
            float minFs = 12f / PpPanelScale(), tagFs = Mathf.Max(15f, minFs), bodyFs = Mathf.Max(16.5f, minFs), titleFs = Mathf.Max(20.5f, minFs + 2f);
            float cardW = LuCardW, pitchH = LuPitchHeightNow;

            _luHolder = MakeFtCol();
            _luHolder.style.position = Position.Absolute;
            _luAppliedRight = RightBesidePp(LuRightX, cardW);
            _luHolder.style.right = new StyleLength(_luAppliedRight); _luHolder.style.top = new StyleLength(LuTopY);
            _luHolder.style.alignItems = new StyleEnum<Align>(Align.FlexEnd);

            _luCard = MakeFtCol();
            _luCard.style.display = DisplayStyle.None; _luCard.style.width = new StyleLength(cardW);
            StyleWebCard(_luCard, look, edge, _weblookOn ? 4f : 5f, _weblookOn ? 3f : 7f);
            if (_clip) _luCard.style.overflow = _hidden;
            Pad(_luCard, _weblookOn ? 12f : 14f, _weblookOn ? 8f : 10f);

            _luTopBand = new VisualElement { pickingMode = PickingMode.Ignore }; _luTopBand.style.position = Position.Absolute;
            _luTopBand.style.left = _luTopBand.style.right = _luTopBand.style.top = new StyleLength(0f); _luTopBand.style.height = new StyleLength(2f);
            _luTopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.40f));
            if (_weblookOn) _luTopBand.style.display = DisplayStyle.None;
            _luCard.Add(_luTopBand);

            var head = MakeFtRow();
            head.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
            if (_weblookOn) { head.style.paddingBottom = new StyleLength(5f); head.style.borderBottomWidth = new StyleFloat(1f); head.style.borderBottomColor = new StyleColor(look.Divider); }
            var headLeft = MakeFtCol(); headLeft.style.flexGrow = headLeft.style.flexShrink = new StyleFloat(1f); headLeft.style.minWidth = new StyleLength(0f);
            var titleRow = MakeFtRow();
            if (_weblookOn) { var kLbl = GoalLabel("선발", tagFs, look.Dim, bold: true); kLbl.style.marginRight = new StyleLength(6f); titleRow.Add(kLbl); }
            _luTitle = GoalLabel("선발 명단", titleFs, look.Text, bold: true);
            _luShapeTag = GoalLabel("", tagFs, look.Accent, bold: true); _luShapeTag.style.marginLeft = new StyleLength(7f);
            if (_weblookOn) StyleWebMinPill(_luShapeTag, look, true);
            titleRow.Add(_luTitle); titleRow.Add(_luShapeTag);
            _luMeta = GoalLabel("", tagFs, look.Dim, bold: false); _luMeta.style.marginTop = new StyleLength(2f); AllowWrap(_luMeta);
            headLeft.Add(titleRow); headLeft.Add(_luMeta); head.Add(headLeft);

            _luBody = MakeFtCol(); _luBody.style.marginTop = new StyleLength(7f);
            _mvLineup.AttachHeader(this, head, _luHolder, _luCard, look, true, _luAppliedRight, LuTopY, cardW,
                f => _luBody.style.display = f ? DisplayStyle.None : DisplayStyle.Flex);
            _luCard.Add(head);

            _luPitch = new VisualElement { pickingMode = PickingMode.Ignore };
            _luPitch.style.height = new StyleLength(pitchH);
            _luPitch.style.backgroundColor = new StyleColor(look.Light ? new Color(0.13f, 0.34f, 0.21f, 0.95f) : new Color(0.06f, 0.17f, 0.12f, 0.96f));
            _luPitch.style.borderTopWidth = _luPitch.style.borderBottomWidth = _luPitch.style.borderLeftWidth = _luPitch.style.borderRightWidth = new StyleFloat(1f);
            _luPitch.style.borderTopColor = _luPitch.style.borderBottomColor = _luPitch.style.borderLeftColor = _luPitch.style.borderRightColor = new StyleColor(new Color(1f, 1f, 1f, 0.16f));
            Round(_luPitch, _weblookOn ? 3.5f : 5f);
            Try(() =>
            {
                var cb = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(new Action<MeshGenerationContext>(PaintLineupPitch));
                _luPitch.generateVisualContent = cb; _luPaintCbs.Add(cb);
            });

            for (int i = 0; i < 11; i++)
            {
                var n = _luNodes[i] = MakeFtCol();
                n.style.position = Position.Absolute; n.style.width = new StyleLength(98f); n.style.alignItems = new StyleEnum<Align>(Align.Center);
                var pill = MakeFtRow(); pill.style.backgroundColor = new StyleColor(_weblookOn ? new Color(0.08f, 0.09f, 0.11f, 0.92f) : new Color(0.05f, 0.08f, 0.12f, 0.86f)); Round(pill, _weblookOn ? 3f : 8f); Pad(pill, 4.5f, 0.5f);
                var dot = _luDots[i] = new VisualElement { pickingMode = PickingMode.Ignore }; dot.style.width = dot.style.height = new StyleLength(6.5f); dot.style.marginRight = new StyleLength(3.5f); Round(dot, 3.25f);
                _luNodePos[i] = GoalLabel("", tagFs, new Color(0.96f, 0.78f, 0.30f, 1f), bold: true);
                pill.Add(dot); pill.Add(_luNodePos[i]);
                var nm = _luNodeName[i] = GoalLabel("", bodyFs, Color.white, bold: true); nm.style.marginTop = new StyleLength(1f); AllowWrap(nm);
                Try(() => nm.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                n.Add(pill); n.Add(nm); _luPitch.Add(n);
            }
            _luBody.Add(_luPitch);

            var watchHdr = GoalLabel("오늘 볼 선수", tagFs, _weblookOn ? look.Dim : look.Accent, bold: true); watchHdr.style.marginTop = new StyleLength(7f); _luBody.Add(watchHdr);
            var watchRow = MakeFtRow(); watchRow.style.marginTop = new StyleLength(3.5f); watchRow.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            watchRow.Add(BuildWatchTile(look, edge, tagFs, bodyFs, out _luOurFaceBox, out _luOurFace, out _luOurInit, out _luOurWatchName, out _luOurWatchStat, 0f));
            watchRow.Add(BuildWatchTile(look, oppEdge, tagFs, bodyFs, out _luOppFaceBox, out _luOppFace, out _luOppInit, out _luOppWatchName, out _luOppWatchStat, 6f));
            _luBody.Add(watchRow);

            _luH2hRow = MakeFtCol(); _luH2hRow.style.marginTop = new StyleLength(6f);
            _luH2hRow.style.backgroundColor = new StyleColor(look.CloseBg); Round(_luH2hRow, _weblookOn ? 3f : 4f); Pad(_luH2hRow, 8f, 4.5f);
            if (_weblookOn) { _luH2hRow.style.borderLeftWidth = new StyleFloat(3f); _luH2hRow.style.borderLeftColor = new StyleColor(look.Accent); }
            _luH2hLbl = GoalLabel("", bodyFs, look.Text, bold: true); AllowWrap(_luH2hLbl);
            _luH2hRow.Add(_luH2hLbl); _luBody.Add(_luH2hRow);

            _luBenchRow = MakeFtCol(); _luBenchRow.style.marginTop = new StyleLength(5f);
            _luBenchLbl = GoalLabel("", tagFs, look.Dim, bold: false); AllowWrap(_luBenchLbl);
            _luBenchRow.Add(_luBenchLbl); _luBody.Add(_luBenchRow);

            _luCard.Add(_luBody); _luHolder.Add(_luCard); root.Add(_luHolder);
            _luVisible = false;
            _luCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM lineup (lab): built inside FM in {_luCreateMs:0.0} ms, {how}.");
        }

        private VisualElement BuildWatchTile(InFmLook look, Color tileEdge, float tagFs, float bodyFs, out VisualElement fBox, out VisualElement face, out Label init, out Label nm, out Label st, float ml)
        {
            var box = MakeFtRow(); box.style.flexGrow = box.style.flexShrink = new StyleFloat(1f); box.style.flexBasis = new StyleLength(0f); box.style.minWidth = new StyleLength(0f);
            if (ml > 0f) box.style.marginLeft = new StyleLength(ml);
            box.style.backgroundColor = new StyleColor(look.CloseBg); Round(box, _weblookOn ? 3.5f : 5f); Pad(box, 7f, 5f);
            if (_weblookOn) { box.style.borderTopWidth = box.style.borderRightWidth = box.style.borderBottomWidth = new StyleFloat(1f); box.style.borderTopColor = box.style.borderRightColor = box.style.borderBottomColor = new StyleColor(look.Border); box.style.borderLeftWidth = new StyleFloat(3f); box.style.borderLeftColor = new StyleColor(tileEdge); }
            using (TimeHitch("ft", nameof(BuildFtFace)))
                BuildFtFace(look, 36f, out fBox, out face, out init);
            var col = MakeFtCol(); col.style.marginLeft = new StyleLength(7f); col.style.flexGrow = col.style.flexShrink = new StyleFloat(1f); col.style.minWidth = new StyleLength(0f);
            nm = GoalLabel("", bodyFs, look.Text, bold: true); AllowWrap(nm);
            st = GoalLabel("", tagFs, look.Dim, bold: false); st.style.marginTop = new StyleLength(1f); AllowWrap(st);
            col.Add(nm); col.Add(st); box.Add(fBox); box.Add(col); return box;
        }

        private static void PaintLineupPitch(MeshGenerationContext ctx)
        {
            var p = ctx.painter2D; if (p == null) return;
            Rect r = ctx.visualElement.contentRect;
            float w = r.width > 10f ? r.width : 446f, h = r.height > 10f ? r.height : LuPitchH;
            p.strokeColor = new Color(1f, 1f, 1f, 0.16f); p.lineWidth = 1.2f;
            p.BeginPath(); p.MoveTo(new Vector2(10f, h * 0.5f)); p.LineTo(new Vector2(w - 10f, h * 0.5f)); p.Stroke();
            p.BeginPath(); p.Arc(new Vector2(w * 0.5f, h * 0.5f), 25f, 0f, 360f); p.Stroke();
            p.BeginPath(); p.MoveTo(new Vector2(w * 0.28f, h)); p.LineTo(new Vector2(w * 0.28f, h - 34f)); p.LineTo(new Vector2(w * 0.72f, h - 34f)); p.LineTo(new Vector2(w * 0.72f, h)); p.Stroke();
            p.BeginPath(); p.MoveTo(new Vector2(w * 0.28f, 0f)); p.LineTo(new Vector2(w * 0.28f, 30f)); p.LineTo(new Vector2(w * 0.72f, 30f)); p.LineTo(new Vector2(w * 0.72f, 0f)); p.Stroke();
        }

        private void SetLineupVisible(bool on)
        {
            if (_luCard == null || _luVisible == on) return;
            _luVisible = on; if (!on) _mvLineup.ClearHot();
            _luCard.style.display = on ? DisplayStyle.Flex : DisplayStyle.None;
        }

        private void SetLuText(Label lbl, string val)
        {
            val ??= ""; if (lbl == null || lbl.text == val) return;
            lbl.text = NoEmoji(val); _luUpdates++;
        }

        private void HideInFmLineup(string why)
        {
            bool had = _luObject != null;
            try { if (_luObject != null) UnityEngine.Object.Destroy(_luObject); } catch (Exception) { }
            try { if (_luSettings != null) UnityEngine.Object.Destroy(_luSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM lineup (lab): removed (" + why + ").");
            _mvLineup.Detach(); _luPaintCbs.Clear();
            _luObject = null; _luSettings = null; _luHolder = _luCard = _luTopBand = _luBody = _luPitch = _luH2hRow = _luBenchRow = null;
            _luOurFaceBox = _luOurFace = _luOppFaceBox = _luOppFace = null;
            _luTitle = _luMeta = _luShapeTag = _luOurInit = _luOurWatchName = _luOurWatchStat = _luOppInit = _luOppWatchName = _luOppWatchStat = _luH2hLbl = _luBenchLbl = null;
            for (int i = 0; i < 11; i++) { _luNodes[i] = _luDots[i] = null; _luNodePos[i] = _luNodeName[i] = null; }
            _luVisible = false; _luDataSig = null;
        }

        private void LogInFmLineupMinute(DateTime now)
        {
            if (_luLogAt == DateTime.MinValue) { _luLogAt = now; return; }
            if ((now - _luLogAt).TotalSeconds < 60) return;
            if (_lineupOn && _luFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM lineup (lab) last minute: frames {_luFrames}, shown {_luShownFrames}, text updates {_luUpdates}, " +
                    $"our work avg {_luTicks * 1e6 / f / _luFrames:0.0} µs/frame, worst {_luTicksMax * 1000.0 / f:0.00} ms, build {(_luCreateMs < 0 ? "-" : _luCreateMs.ToString("0.0"))} ms.");
            }
            _luLogAt = now; _luTicks = _luTicksMax = _luFrames = _luUpdates = _luShownFrames = 0;
        }
    }
}
