using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>infm-ft-v1 (LAB, default OFF): C#-only full-time result card inside FM27 (tc, top 150, width &lt;= 460, 25 s, RecapOnly-ready).</summary>
    internal sealed partial class ReportPanel
    {
        private const float FtTopY = 150f, FtMaxW = 460f, FtMinW = 380f;
        private const double FtHoldSeconds = 600.0;   // ft-stay-v1 (PC 12-14): stays until ×, the recap panel or 10 min
        internal static volatile bool InFmFtWanted;

        private GameObject _ftObject;
        private PanelSettings _ftSettings;
        private VisualElement _ftHolder, _ftCard, _ftGoalSec, _ftMomRow, _ftTopSec;
        private Label _ftResBadge, _ftScoreLbl, _ftCompLbl, _ftMomName, _ftMomVal, _ftAttLbl;
        private readonly Label[] _ftHomeGoals = new Label[4], _ftAwayGoals = new Label[4], _ftTopNames = new Label[3], _ftTopVals = new Label[3];
        private readonly VisualElement[] _ftTopRows = new VisualElement[3];
        private Button _ftClose;
        private Il2CppSystem.Action _ftCloseHandler;
        private readonly List<object> _ftHover = new();
        private bool _ftHot, _ftLmbWasDown, _ftDismissAsk, _ftOn, _ftBroken, _ftActive;
        private DateTime _ftNextLook = DateTime.MinValue, _ftShownAt = DateTime.MinValue, _ftLogAt = DateTime.MinValue;
        private string _ftShownKey, _ftResCache, _ftScoreCache, _ftCompCache, _ftMomNameCache, _ftMomValCache, _ftAttCache;
        private readonly string[] _ftHgCache = new string[4], _ftAgCache = new string[4], _ftTnCache = new string[3], _ftTvCache = new string[3];
        private long _ftTicks, _ftTicksMax, _ftFrames, _ftUpdates, _ftShownFrames;
        private double _ftCreateMs = -1;

        private void TickInFmFt()
        {
            if (_ftBroken) return;
            if (!_ftOn) { if (_ftObject != null) HideInFmFt("off"); return; }

            var now = DateTime.UtcNow;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _ftFrames++;
                if (_ftDismissAsk) { _ftDismissAsk = false; Plugin.L.LogInfo("In-FM ft (lab): closed by × (click)."); DismissInFmFt(); }
                else if (_ftActive && (_ftHot || _ftLmbWasDown))
                {
                    bool lmb = IsDown(VkLButton) && GameHasFocus();
                    if (_ftHot && _ftLmbWasDown && !lmb) { _ftHot = _ftLmbWasDown = false; Plugin.L.LogInfo("In-FM ft (lab): closed by × (pointer up)."); DismissInFmFt(); }
                    else _ftLmbWasDown = lmb;
                }

                if (_open) { if (_ftActive) { Plugin.L.LogInfo("In-FM ft (lab): closed (recap panel open)."); DismissInFmFt(); } return; }
                if (_ftActive)
                {
                    if ((now - _ftShownAt).TotalSeconds >= FtHoldSeconds) { Plugin.L.LogInfo("In-FM ft (lab): closed (10 min)."); DismissInFmFt(); return; }
                    _ftShownFrames++;
                }
                if (now < _ftNextLook) return;
                _ftNextLook = now.AddMilliseconds(500);

                var ft = LiveMatch.FullTimeNow;
                if (ft == null || ft.replay == "True" || !IsMatchFinished(ft.done, ft.period, ft.time)) return;
                if (_ifDelay > 0 && _ifDelay <= 30 && _igSeenAt != DateTime.MinValue && (now - _igSeenAt).TotalSeconds < _ifDelay) return;

                string key = (ft.date ?? "") + "|" + (ft.home ?? "") + "|" + (ft.away ?? "");
                if (!_ftActive)
                {
                    if (key == _ftShownKey) return;
                    _ftShownKey = key; _ftShownAt = now; _ftActive = true;
                    if (_ftObject == null) BuildInFmFt();
                    SetFtDisplay(_ftCard, true);
                    Plugin.L.LogInfo($"In-FM ft (lab): shown for {ft.home} {ft.hs}-{ft.@as} {ft.away}.");
                }
                if (key == _ftShownKey && _ftObject != null) PopulateInFmFt(ft);
            }
            catch (Exception e)
            {
                _ftBroken = true;
                try { Plugin.L.LogWarning("In-FM ft (lab) switched off for this session after an error: " + e.Message); } catch (Exception) { }
                HideInFmFt("error");
            }
            finally
            {
                try { long spent = Stopwatch.GetTimestamp() - t0; _ftTicks += spent; if (spent > _ftTicksMax) _ftTicksMax = spent; LogInFmFtMinute(now); }
                catch (Exception) { }
            }
        }

        private void PopulateInFmFt(LiveMatch.Detail d)
        {
            var look = _igLook;
            _ftCard.style.borderLeftColor = new StyleColor(look.ResolveClubEdge(TryGetOurClubColor()));
            int hs = Whole(d.hs), @as = Whole(d.@as), us = d.mineHome ? hs : @as, them = d.mineHome ? @as : hs;
            Color resCol = us > them ? (look.Light ? new Color(0.11f, 0.48f, 0.27f, 1f) : new Color(0.32f, 0.86f, 0.54f, 1f)) : us < them ? look.CancelEdge : look.Dim;
            _ftResBadge.style.color = new StyleColor(resCol);
            SetFtText(_ftResBadge, ref _ftResCache, us > them ? "승" : us < them ? "패" : "무");
            SetFtText(_ftScoreLbl, ref _ftScoreCache, " ·  " + ShortClub(d.home) + " " + ScoreText(hs) + " - " + ScoreText(@as) + " " + ShortClub(d.away));

            bool hasComp = !string.IsNullOrWhiteSpace(d.comp);
            SetFtDisplay(_ftCompLbl, hasComp);
            if (hasComp) SetFtText(_ftCompLbl, ref _ftCompCache, d.comp.Trim());

            int hg = FillFtScorers(d.hInc, _ftHomeGoals, _ftHgCache), ag = FillFtScorers(d.aInc, _ftAwayGoals, _ftAgCache);
            SetFtDisplay(_ftGoalSec, hg > 0 || ag > 0);

            PickFtTop3(d.mineHome ? d.hMen : d.aMen, out var m1, out var m2, out var m3);
            string momName = !string.IsNullOrWhiteSpace(d.potm) ? ShortPerson(d.potm) : (m1 != null ? ShortPerson(m1.name) : "");
            double? momR = d.potmRating ?? FindManRating(d.hMen, d.aMen, d.potm) ?? m1?.rating;
            SetFtDisplay(_ftMomRow, momName.Length > 0);
            if (momName.Length > 0)
            {
                SetFtText(_ftMomName, ref _ftMomNameCache, momName);
                SetFtText(_ftMomVal, ref _ftMomValCache, momR is double mr && mr > 0 ? mr.ToString("0.0", CultureInfo.InvariantCulture) : "");
            }

            SetFtDisplay(_ftTopSec, m1 != null);
            BindFtTopRow(0, m1); BindFtTopRow(1, m2); BindFtTopRow(2, m3);

            bool hasAtt = d.att is int att && att > 0;
            SetFtDisplay(_ftAttLbl, hasAtt);
            if (hasAtt) SetFtText(_ftAttLbl, ref _ftAttCache, "관중 " + d.att.Value.ToString("N0", CultureInfo.InvariantCulture) + "명");
        }

        private int FillFtScorers(List<LiveMatch.Inc> list, Label[] labels, string[] cache)
        {
            int n = 0;
            if (list != null)
            {
                for (int i = 0; i < list.Count && n < 4; i++)
                {
                    var inc = list[i];
                    if (inc == null || string.IsNullOrWhiteSpace(inc.p)) continue;
                    int kind = LiveMatch.GoalIncidentKind(inc.type);
                    if (kind != 1 && kind != 2) continue;
                    string who = kind == 2 ? FormatOwnGoal(inc.p) : ShortPerson(inc.p), min = FormatMinute(inc.time);
                    SetFtDisplay(labels[n], true);
                    SetFtText(labels[n], ref cache[n], min.Length > 0 ? who + " " + min : who);
                    n++;
                }
            }
            for (int i = n; i < 4; i++) SetFtDisplay(labels[i], false);
            return n;
        }

        private static double? FindManRating(List<LiveMatch.Man> h, List<LiveMatch.Man> a, string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return null;
            for (int s = 0; s < 2; s++)
            {
                var list = s == 0 ? h : a;
                if (list == null) continue;
                for (int i = 0; i < list.Count; i++)
                    if (list[i] != null && string.Equals(list[i].name, name, StringComparison.OrdinalIgnoreCase)) return list[i].rating;
            }
            return null;
        }

        private static void PickFtTop3(List<LiveMatch.Man> men, out LiveMatch.Man m1, out LiveMatch.Man m2, out LiveMatch.Man m3)
        {
            m1 = m2 = m3 = null;
            if (men == null) return;
            double r1 = -1, r2 = -1, r3 = -1;
            for (int i = 0; i < men.Count; i++)
            {
                var m = men[i];
                if (m == null || string.IsNullOrWhiteSpace(m.name) || !(m.rating is double r) || r <= 0) continue;
                if (r > r1) { r3 = r2; m3 = m2; r2 = r1; m2 = m1; r1 = r; m1 = m; }
                else if (r > r2) { r3 = r2; m3 = m2; r2 = r; m2 = m; }
                else if (r > r3) { r3 = r; m3 = m; }
            }
        }

        private void BindFtTopRow(int idx, LiveMatch.Man m)
        {
            SetFtDisplay(_ftTopRows[idx], m != null);
            if (m == null) return;
            SetFtText(_ftTopNames[idx], ref _ftTnCache[idx], (idx + 1).ToString(CultureInfo.InvariantCulture) + ". " + ShortPerson(m.name));
            SetFtText(_ftTopVals[idx], ref _ftTvCache[idx], m.rating is double r ? r.ToString("0.0", CultureInfo.InvariantCulture) : "-");
        }

        private void BuildInFmFt()
        {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFmFt", 2.4f, out var own);
            _ftObject = host; _ftSettings = own; root.pickingMode = PickingMode.Ignore;
            var look = _igLook;

            _ftHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _ftHolder.style.position = new StyleEnum<Position>(Position.Absolute);
            _ftHolder.style.left = _ftHolder.style.right = new StyleLength(0f);
            _ftHolder.style.top = new StyleLength(FtTopY);
            _ftHolder.style.alignItems = new StyleEnum<Align>(Align.Center);

            _ftCard = new VisualElement { pickingMode = PickingMode.Ignore };
            _ftCard.style.minWidth = new StyleLength(FtMinW); _ftCard.style.maxWidth = new StyleLength(FtMaxW);
            _ftCard.style.backgroundColor = new StyleColor(look.Bg);
            _ftCard.style.borderTopWidth = _ftCard.style.borderRightWidth = _ftCard.style.borderBottomWidth = new StyleFloat(1f);
            _ftCard.style.borderTopColor = _ftCard.style.borderRightColor = _ftCard.style.borderBottomColor = new StyleColor(look.Border);
            _ftCard.style.borderLeftWidth = new StyleFloat(5f);
            _ftCard.style.borderLeftColor = new StyleColor(look.ResolveClubEdge(TryGetOurClubColor()));
            Round(_ftCard, 7f); Pad(_ftCard, 16f, 12f);

            var head = MakeFtRow(); var headLeft = MakeFtRow();
            headLeft.style.flexGrow = headLeft.style.flexShrink = new StyleFloat(1f);
            headLeft.Add(_ftResBadge = GoalLabel("", 20f, look.Accent, bold: true));
            headLeft.Add(_ftScoreLbl = GoalLabel("", 20f, look.Text, bold: true));
            head.Add(headLeft);
            Try(() => head.Add(_ftClose = BuildFtCloseButton(look)));
            _ftCard.Add(head);

            _ftCompLbl = GoalLabel("", 18f, look.Dim, bold: false); _ftCompLbl.style.marginTop = new StyleLength(2f);
            _ftCard.Add(_ftCompLbl);

            _ftGoalSec = new VisualElement { pickingMode = PickingMode.Ignore };
            _ftGoalSec.Add(MakeFtSep(look));
            var cols = MakeFtRow(); cols.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
            var hCol = new VisualElement { pickingMode = PickingMode.Ignore }; var aCol = new VisualElement { pickingMode = PickingMode.Ignore };
            hCol.style.flexGrow = aCol.style.flexGrow = new StyleFloat(1f); hCol.style.marginRight = new StyleLength(10f);
            for (int i = 0; i < 4; i++)
            {
                hCol.Add(_ftHomeGoals[i] = GoalLabel("", 18f, look.Text, bold: false));
                aCol.Add(_ftAwayGoals[i] = GoalLabel("", 18f, look.Text, bold: false));
                if (i > 0) _ftHomeGoals[i].style.marginTop = _ftAwayGoals[i].style.marginTop = new StyleLength(2f);
                _ftHgCache[i] = _ftAgCache[i] = null;
            }
            cols.Add(hCol); cols.Add(aCol); _ftGoalSec.Add(cols); _ftCard.Add(_ftGoalSec);

            _ftMomRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _ftMomRow.Add(MakeFtSep(look));
            var momLine = MakeFtRow();
            var momTag = GoalLabel("MOM", 18f, look.Accent, bold: true); momTag.style.marginRight = new StyleLength(8f);
            _ftMomName = GoalLabel("", 18f, look.Text, bold: true); _ftMomName.style.flexGrow = new StyleFloat(1f);
            _ftMomVal = GoalLabel("", 18f, look.Accent, bold: true);
            momLine.Add(momTag); momLine.Add(_ftMomName); momLine.Add(_ftMomVal);
            _ftMomRow.Add(momLine); _ftCard.Add(_ftMomRow);

            _ftTopSec = new VisualElement { pickingMode = PickingMode.Ignore };
            _ftTopSec.Add(MakeFtSep(look));
            _ftTopSec.Add(GoalLabel("우리 평점 TOP 3", 18f, look.Dim, bold: true));
            for (int i = 0; i < 3; i++)
            {
                var r = MakeFtRow(); r.style.marginTop = new StyleLength(3f);
                _ftTopNames[i] = GoalLabel("", 18f, look.Text, bold: false); _ftTopNames[i].style.flexGrow = new StyleFloat(1f);
                _ftTopVals[i] = GoalLabel("", 18f, i == 0 ? look.Accent : look.Text, bold: true);
                r.Add(_ftTopNames[i]); r.Add(_ftTopVals[i]);
                _ftTopSec.Add(_ftTopRows[i] = r);
                _ftTnCache[i] = _ftTvCache[i] = null;
            }
            _ftCard.Add(_ftTopSec);

            _ftAttLbl = GoalLabel("", 18f, look.Dim, bold: false); _ftAttLbl.style.marginTop = new StyleLength(7f);
            _ftCard.Add(_ftAttLbl);

            _ftHolder.Add(_ftCard); root.Add(_ftHolder);
            _ftResCache = _ftScoreCache = _ftCompCache = _ftMomNameCache = _ftMomValCache = _ftAttCache = null;
            _ftCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM ft (lab): built inside FM in {_ftCreateMs:0.0} ms, {how}.");
        }

        private Button BuildFtCloseButton(InFmLook look)
        {
            _ftCloseHandler = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(new Action(() => _ftDismissAsk = true));
            var close = new Button { text = "×", pickingMode = PickingMode.Position };
            close.style.fontSize = new StyleLength(18f); close.style.color = new StyleColor(look.Dim);
            close.style.backgroundColor = new StyleColor(look.CloseBg);
            close.style.width = close.style.height = new StyleLength(24f); close.style.marginLeft = new StyleLength(12f);
            close.style.paddingLeft = close.style.paddingRight = close.style.paddingTop = close.style.paddingBottom = new StyleLength(0f);
            close.style.borderTopWidth = close.style.borderBottomWidth = close.style.borderLeftWidth = close.style.borderRightWidth = new StyleFloat(1f);
            close.style.borderTopColor = close.style.borderBottomColor = close.style.borderLeftColor = close.style.borderRightColor = new StyleColor(look.Border);
            Try(() => close.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            Round(close, 5f);
            if (_haveFont) Try(() => close.style.unityFontDefinition = new StyleFontDefinition(_font));
            close.add_clicked(_ftCloseHandler);
            _ftHot = false;
            var enter = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(new Action<PointerEnterEvent>(_ => _ftHot = true));
            var leave = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(new Action<PointerLeaveEvent>(_ => _ftHot = false));
            close.RegisterCallback(enter, TrickleDown.NoTrickleDown); close.RegisterCallback(leave, TrickleDown.NoTrickleDown);
            _ftHover.Add(enter); _ftHover.Add(leave);
            return close;
        }

        private static VisualElement MakeFtRow()
        {
            var r = new VisualElement { pickingMode = PickingMode.Ignore };
            r.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            r.style.alignItems = new StyleEnum<Align>(Align.Center);
            return r;
        }

        private static VisualElement MakeFtSep(InFmLook look)
        {
            var s = new VisualElement { pickingMode = PickingMode.Ignore };
            s.style.height = new StyleLength(1f); s.style.marginTop = s.style.marginBottom = new StyleLength(8f);
            s.style.backgroundColor = new StyleColor(look.Divider);
            return s;
        }

        private static void SetFtDisplay(VisualElement el, bool show)
        {
            if (el == null) return;
            var want = show ? DisplayStyle.Flex : DisplayStyle.None;
            if (el.style.display != want) el.style.display = new StyleEnum<DisplayStyle>(want);
        }

        private void SetFtText(Label label, ref string cache, string value) { value ??= ""; if (value == cache) return; cache = value; label.text = NoEmoji(value); _ftUpdates++; }
        private void DismissInFmFt() { _ftActive = false; _ftHot = _ftLmbWasDown = _ftDismissAsk = false; SetFtDisplay(_ftCard, false); }

        private void HideInFmFt(string why)
        {
            bool had = _ftObject != null; _ftActive = false;
            try { if (_ftObject != null) UnityEngine.Object.Destroy(_ftObject); } catch (Exception) { }
            try { if (_ftSettings != null) UnityEngine.Object.Destroy(_ftSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM ft (lab): removed (" + why + ").");
            _ftObject = null; _ftSettings = null; _ftHolder = _ftCard = _ftGoalSec = _ftMomRow = _ftTopSec = null;
            _ftResBadge = _ftScoreLbl = _ftCompLbl = _ftMomName = _ftMomVal = _ftAttLbl = null;
            for (int i = 0; i < 4; i++) _ftHomeGoals[i] = _ftAwayGoals[i] = null;
            for (int i = 0; i < 3; i++) { _ftTopRows[i] = null; _ftTopNames[i] = _ftTopVals[i] = null; }
            _ftClose = null; _ftCloseHandler = null; _ftHover.Clear(); _ftHot = _ftLmbWasDown = _ftDismissAsk = false;
        }

        private void LogInFmFtMinute(DateTime now)
        {
            if (_ftLogAt == DateTime.MinValue) { _ftLogAt = now; return; }
            if ((now - _ftLogAt).TotalSeconds < 60) return;
            if (_ftOn && _ftFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM ft (lab) last minute: frames {_ftFrames}, shown {_ftShownFrames}, text updates {_ftUpdates}, " +
                    $"our work avg {_ftTicks * 1e6 / f / _ftFrames:0.0} µs/frame, worst {_ftTicksMax * 1000.0 / f:0.00} ms, build {(_ftCreateMs < 0 ? "-" : _ftCreateMs.ToString("0.0"))} ms.");
            }
            _ftLogAt = now; _ftTicks = _ftTicksMax = _ftFrames = _ftUpdates = _ftShownFrames = 0;
        }
    }
}