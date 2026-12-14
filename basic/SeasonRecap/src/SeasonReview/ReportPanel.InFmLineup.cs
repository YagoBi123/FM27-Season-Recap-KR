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
    /// infm-lineup-v1 (LAB, default OFF): broadcast pre-match line-up &amp; formation card (520 px, top-right beside pp).
    /// Shown from pre-match / kick-off through 20 s into the match, then auto-folds to its header row.
    /// Uses <see cref="LiveHub.PosByName"/> (position, never shirt numbers), <c>_scorerFaces</c>, H2H in memory, and up to 7 bench names.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const float LuWidth = 520f, LuPitchH = 260f, LuTopY = 106f, LuRightX = 24f;
        private const double LuAutoFoldSeconds = 20.0;

        private GameObject _luObject;
        private PanelSettings _luSettings;
        private VisualElement _luHolder, _luCard, _luTopBand, _luBody, _luPitch, _luH2hRow, _luBenchRow;
        private VisualElement _luOurFaceBox, _luOurFace, _luOppFaceBox, _luOppFace;
        private Label _luTitle, _luMeta, _luShapeTag, _luOurInit, _luOurWatchName, _luOurWatchStat, _luOppInit, _luOppWatchName, _luOppWatchStat, _luH2hLbl, _luBenchLbl;
        private readonly VisualElement[] _luNodes = new VisualElement[11], _luDots = new VisualElement[11];
        private readonly Label[] _luNodePos = new Label[11], _luNodeName = new Label[11];
        private readonly List<object> _luPaintCbs = new();

        private bool _luDone;   // lu-gone-v1 (PC 2bac4658: the folded strip stayed top-right until 27′)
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
                if (!_luBuiltForMatch && minNum > 3) { SetLineupVisible(false); return; } // joined mid-match: skip pre-match card

                if (_luObject == null) BuildInFmLineup();
                _mvLineup.Tick(this, mk, _luVisible, () => SetLineupVisible(false));
                if (_mvLineup.IsClosed(mk)) { SetLineupVisible(false); return; }

                if (!_mvLineup.HasSavedCustomPos())
                {
                    float wantR = RightBesidePp(LuRightX, LuWidth);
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
                        if (!_mvLineup.Folded) { _mvLineup.Folded = true; _mvLineup.ApplyFold(); }
                    }
                    if (_luAutoFolded && _mvLineup.Folded && minNum >= 5) { _luDone = true; SetLineupVisible(false); }   // lu-gone-v1: auto-folded and left alone → gone by 5′ (unfolded by hand = stays)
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
                try { long sp = Stopwatch.GetTimestamp() - t0; _luTicks += sp; if (sp > _luTicksMax) _luTicksMax = sp; LogInFmLineupMinute(now); }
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
            Color edge = look.ResolveClubEdge(TryGetOurClubColor()), oppEdge = look.OpponentEdge;
            _luCard.style.borderLeftColor = new StyleColor(edge);
            _luTopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.40f));

            string opp = m.mineHome ? m.away : m.home, ours = m.mineHome ? m.home : m.away;
            SetLuText(_luTitle, ShortClub(ours) + " 선발 명단");
            string comp = (m.comp ?? "").Trim(), stage = (m.stage ?? "").Trim(), ha = m.mineHome ? "홈" : "원정";
            string meta = (comp.Length > 0 ? comp + " · " : "") + (stage.Length > 0 ? stage + " · " : "") + ha + " vs " + ShortClub(opp);
            SetLuText(_luMeta, meta);

            // Group starters into tactical bands (0=GK, 1=DEF, 2=DM/MC, 3=AM/W, 4=FWD) and compute formation string
            var bands = new List<int>[5];
            for (int b = 0; b < 5; b++) bands[b] = new List<int>(6);
            for (int i = 0; i < starters.Count; i++) bands[starters[i].Band].Add(i);
            for (int b = 1; b < 5; b++) bands[b].Sort((a, c) => starters[a].Lane.CompareTo(starters[c].Lane));

            var shapeParts = new List<string>(4);
            for (int b = 1; b < 5; b++) if (bands[b].Count > 0) shapeParts.Add(ScoreText(bands[b].Count));
            SetLuText(_luShapeTag, shapeParts.Count >= 2 ? string.Join("-", shapeParts) : "선발 XI");

            var activeBands = new List<int>(5);
            for (int b = 0; b < 5; b++) if (bands[b].Count > 0) activeBands.Add(b);
            float pitchW = LuWidth - 36f;
            for (int i = 0; i < 11; i++) _luNodes[i].style.display = DisplayStyle.None;

            int placed = 0;
            for (int bi = 0; bi < activeBands.Count; bi++)
            {
                var rowList = bands[activeBands[bi]];
                // GK near bottom (y = 206), forwards near top (y = 18)
                float t = activeBands.Count <= 1 ? 0.5f : bi / (float)(activeBands.Count - 1);
                float y = Mathf.Round(206f - t * 186f);
                for (int j = 0; j < rowList.Count && placed < 11; j++, placed++)
                {
                    var st = starters[rowList[j]];
                    float xCenter = pitchW * (j + 1f) / (rowList.Count + 1f);
                    var node = _luNodes[placed];
                    node.style.display = DisplayStyle.Flex;
                    node.style.left = new StyleLength(Mathf.Clamp(xCenter - 46f, 2f, pitchW - 94f));
                    node.style.top = new StyleLength(y);
                    _luDots[placed].style.backgroundColor = new StyleColor(st.Band == 0 ? look.Accent : edge);
                    SetLuText(_luNodePos[placed], st.Pos);
                    SetLuText(_luNodeName[placed], ShortPitchName(st.Name));
                }
            }

            // Players to watch: our season top scorer & opponent top scorer / key forward
            var (ourStar, ourLine) = PickOurWatchPlayer(starters);
            BindFtFace(_luOurFaceBox, _luOurFace, _luOurInit, ourStar, edge);
            SetLuText(_luOurWatchName, PpName(ourStar));
            SetLuText(_luOurWatchStat, ourLine);

            var (oppStar, oppLine) = LiveHub.OpponentWatchPlayer(opp, m.mineHome ? m.aMen : m.hMen);
            BindFtFace(_luOppFaceBox, _luOppFace, _luOppInit, oppStar, oppEdge);
            SetLuText(_luOppWatchName, PpName(oppStar));
            SetLuText(_luOppWatchStat, oppLine);

            // Head-to-head one-liner (only if already in memory)
            string h2h = LiveHub.LastH2hLine(opp, m.date);
            _luH2hRow.style.display = h2h.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
            if (h2h.Length > 0) SetLuText(_luH2hLbl, h2h);

            // Bench one-liner: up to 7 substitutes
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
            string s = raw.Trim();
            int sp = s.LastIndexOf(' ');
            if (sp > 0 && sp < s.Length - 1) s = s.Substring(sp + 1).Trim();
            return s.Length <= 10 ? s : s.Substring(0, 9) + "…";
        }

        private void BuildInFmLineup()
        {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFmLineup", 2.38f, out var own);
            _luObject = host; _luSettings = own; root.pickingMode = PickingMode.Ignore;
            _luPaintCbs.Clear();
            var look = _igLook; var edge = look.ResolveClubEdge(TryGetOurClubColor());

            _luHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _luHolder.style.position = Position.Absolute;
            _luAppliedRight = RightBesidePp(LuRightX, LuWidth);
            _luHolder.style.right = new StyleLength(_luAppliedRight); _luHolder.style.top = new StyleLength(LuTopY);
            _luHolder.style.alignItems = new StyleEnum<Align>(Align.FlexEnd);

            _luCard = new VisualElement { pickingMode = PickingMode.Ignore };
            _luCard.style.display = DisplayStyle.None; _luCard.style.width = new StyleLength(LuWidth);
            _luCard.style.backgroundColor = new StyleColor(look.Bg);
            _luCard.style.borderTopWidth = _luCard.style.borderRightWidth = _luCard.style.borderBottomWidth = new StyleFloat(1f);
            _luCard.style.borderTopColor = _luCard.style.borderRightColor = _luCard.style.borderBottomColor = new StyleColor(look.Border);
            _luCard.style.borderLeftWidth = new StyleFloat(5f); _luCard.style.borderLeftColor = new StyleColor(edge);
            if (_clip) _luCard.style.overflow = _hidden;
            Round(_luCard, 8f); Pad(_luCard, 16f, 12f);

            _luTopBand = new VisualElement { pickingMode = PickingMode.Ignore }; _luTopBand.style.position = Position.Absolute;
            _luTopBand.style.left = _luTopBand.style.right = _luTopBand.style.top = new StyleLength(0f); _luTopBand.style.height = new StyleLength(2f);
            _luTopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.40f)); _luCard.Add(_luTopBand);

            var head = MakeFtRow();
            var headLeft = new VisualElement { pickingMode = PickingMode.Ignore }; headLeft.style.flexGrow = headLeft.style.flexShrink = new StyleFloat(1f);
            var titleRow = MakeFtRow();
            _luTitle = GoalLabel("선발 명단", 19f, look.Text, bold: true);
            _luShapeTag = GoalLabel("", 15f, look.Accent, bold: true); _luShapeTag.style.marginLeft = new StyleLength(10f);
            titleRow.Add(_luTitle); titleRow.Add(_luShapeTag);
            _luMeta = GoalLabel("", 14f, look.Dim, bold: false); _luMeta.style.marginTop = new StyleLength(2f);
            headLeft.Add(titleRow); headLeft.Add(_luMeta); head.Add(headLeft);

            _luBody = new VisualElement { pickingMode = PickingMode.Ignore }; _luBody.style.marginTop = new StyleLength(10f);
            _mvLineup.AttachHeader(this, head, _luHolder, _luCard, look, true, _luAppliedRight, LuTopY, LuWidth,
                f => _luBody.style.display = f ? DisplayStyle.None : DisplayStyle.Flex);
            _luCard.Add(head);

            // Pitch board (260 px)
            _luPitch = new VisualElement { pickingMode = PickingMode.Ignore };
            _luPitch.style.height = new StyleLength(LuPitchH);
            _luPitch.style.backgroundColor = new StyleColor(look.Light ? new Color(0.14f, 0.36f, 0.22f, 0.94f) : new Color(0.07f, 0.19f, 0.13f, 0.94f));
            _luPitch.style.borderTopWidth = _luPitch.style.borderBottomWidth = _luPitch.style.borderLeftWidth = _luPitch.style.borderRightWidth = new StyleFloat(1f);
            _luPitch.style.borderTopColor = _luPitch.style.borderBottomColor = _luPitch.style.borderLeftColor = _luPitch.style.borderRightColor = new StyleColor(new Color(1f, 1f, 1f, 0.18f));
            Round(_luPitch, 6f);
            Try(() =>
            {
                var cb = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(new Action<MeshGenerationContext>(PaintLineupPitch));
                _luPitch.generateVisualContent = cb; _luPaintCbs.Add(cb);
            });

            for (int i = 0; i < 11; i++)
            {
                var n = _luNodes[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                n.style.position = Position.Absolute; n.style.width = new StyleLength(92f); n.style.alignItems = new StyleEnum<Align>(Align.Center);
                var pill = MakeFtRow(); pill.style.backgroundColor = new StyleColor(new Color(0.05f, 0.08f, 0.12f, 0.86f)); Round(pill, 9f); Pad(pill, 6f, 1f);
                var dot = _luDots[i] = new VisualElement { pickingMode = PickingMode.Ignore }; dot.style.width = dot.style.height = new StyleLength(8f); dot.style.marginRight = new StyleLength(4f); Round(dot, 4f);
                _luNodePos[i] = GoalLabel("", 13.5f, new Color(0.96f, 0.78f, 0.30f, 1f), bold: true);
                pill.Add(dot); pill.Add(_luNodePos[i]);
                _luNodeName[i] = GoalLabel("", 14f, Color.white, bold: true); _luNodeName[i].style.marginTop = new StyleLength(1f);
                n.Add(pill); n.Add(_luNodeName[i]); _luPitch.Add(n);
            }
            _luBody.Add(_luPitch);

            // Players to watch (our top scorer vs opponent key man)
            var watchHdr = GoalLabel("오늘 볼 선수", 14f, look.Accent, bold: true); watchHdr.style.marginTop = new StyleLength(10f); _luBody.Add(watchHdr);
            var watchRow = MakeFtRow(); watchRow.style.marginTop = new StyleLength(4f);
            watchRow.Add(BuildWatchTile(look, out _luOurFaceBox, out _luOurFace, out _luOurInit, out _luOurWatchName, out _luOurWatchStat, 0f));
            watchRow.Add(BuildWatchTile(look, out _luOppFaceBox, out _luOppFace, out _luOppInit, out _luOppWatchName, out _luOppWatchStat, 10f));
            _luBody.Add(watchRow);

            // H2H & Bench rows
            _luH2hRow = new VisualElement { pickingMode = PickingMode.Ignore }; _luH2hRow.style.marginTop = new StyleLength(8f);
            _luH2hRow.style.backgroundColor = new StyleColor(look.CloseBg); Round(_luH2hRow, 5f); Pad(_luH2hRow, 10f, 5f);
            _luH2hRow.Add(_luH2hLbl = GoalLabel("", 14.5f, look.Text, bold: true)); _luBody.Add(_luH2hRow);

            _luBenchRow = new VisualElement { pickingMode = PickingMode.Ignore }; _luBenchRow.style.marginTop = new StyleLength(7f);
            _luBenchRow.Add(_luBenchLbl = GoalLabel("", 14f, look.Dim, bold: false)); _luBody.Add(_luBenchRow);

            _luCard.Add(_luBody); _luHolder.Add(_luCard); root.Add(_luHolder);
            _luVisible = false;
            _luCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM lineup (lab): built inside FM in {_luCreateMs:0.0} ms, {how}.");
        }

        private VisualElement BuildWatchTile(InFmLook look, out VisualElement fBox, out VisualElement face, out Label init, out Label nm, out Label st, float ml)
        {
            var box = MakeFtRow(); box.style.flexGrow = box.style.flexShrink = new StyleFloat(1f); box.style.minWidth = new StyleLength(0f);
            if (ml > 0f) box.style.marginLeft = new StyleLength(ml);
            box.style.backgroundColor = new StyleColor(look.CloseBg); Round(box, 6f); Pad(box, 9f, 6f);
            BuildFtFace(look, 38f, out fBox, out face, out init);
            var col = new VisualElement { pickingMode = PickingMode.Ignore }; col.style.marginLeft = new StyleLength(9f); col.style.flexGrow = col.style.flexShrink = new StyleFloat(1f); col.style.minWidth = new StyleLength(0f);
            nm = GoalLabel("", 15.5f, look.Text, bold: true);
            st = GoalLabel("", 13.5f, look.Dim, bold: false); st.style.marginTop = new StyleLength(1f);
            col.Add(nm); col.Add(st); box.Add(fBox); box.Add(col); return box;
        }

        private static void PaintLineupPitch(MeshGenerationContext ctx)
        {
            var p = ctx.painter2D; if (p == null) return;
            Rect r = ctx.visualElement.contentRect;
            float w = r.width > 10f ? r.width : 488f, h = r.height > 10f ? r.height : LuPitchH;
            p.strokeColor = new Color(1f, 1f, 1f, 0.16f); p.lineWidth = 1.2f;
            p.BeginPath(); p.MoveTo(new Vector2(10f, h * 0.5f)); p.LineTo(new Vector2(w - 10f, h * 0.5f)); p.Stroke();
            p.BeginPath(); p.Arc(new Vector2(w * 0.5f, h * 0.5f), 28f, 0f, 360f); p.Stroke();
            p.BeginPath(); p.MoveTo(new Vector2(w * 0.28f, h)); p.LineTo(new Vector2(w * 0.28f, h - 38f)); p.LineTo(new Vector2(w * 0.72f, h - 38f)); p.LineTo(new Vector2(w * 0.72f, h)); p.Stroke();
            p.BeginPath(); p.MoveTo(new Vector2(w * 0.28f, 0f)); p.LineTo(new Vector2(w * 0.28f, 34f)); p.LineTo(new Vector2(w * 0.72f, 34f)); p.LineTo(new Vector2(w * 0.72f, 0f)); p.Stroke();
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
