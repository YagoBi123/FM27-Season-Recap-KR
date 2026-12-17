using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-ht-v1 (LAB, default OFF): C#-only half-time card inside FM27 (right 24, top 150, width &lt;= 380)
    /// shown only while <see cref="IsHalfTimePeriod"/> is true. Enabled by <c>[Lab] InFmHt</c> or switch word <c>ht</c>.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const float HtRightX = 24f, HtTopY = 150f, HtWidth = 368f;
        private float _htRightNow = 24f;
        private static readonly (string Key1, string Key2, string Label, int Kind)[] HtStatDefs =
        {
            ("TotalShots", "Shots", "슈팅", 0),
            ("ShotsOnTarget", "ShotsOnTarget", "유효 슈팅", 0),
            ("ExpectedGoals", "ExpectedGoals", "xG", 1),
            ("TotalPossession", "Possession", "점유율", 2),
        };

        private GameObject _htObject;
        private PanelSettings _htSettings;
        private VisualElement _htCard, _htBody, _htStatsSep, _htMenSep, _htBestRow, _htWarnRow, _htSubsRow, _htAdvRow;
        private Label _htHeadTag, _htHeadScore, _htBestTag, _htBestName, _htBestVal, _htWarnTag, _htWarnName, _htWarnVal, _htSubsText, _htAdvText;
        private readonly VisualElement[] _htStatRows = new VisualElement[4], _htBarHome = new VisualElement[4], _htBarAway = new VisualElement[4];
        private readonly Label[] _htStatHome = new Label[4], _htStatName = new Label[4], _htStatAway = new Label[4];

        private bool _htOn, _htBroken;
        private Action _htCloseForMatch;
        private DateTime _htNextLook = DateTime.MinValue, _htLogAt = DateTime.MinValue;
        private string _htHeadScoreCache, _htBestNameCache, _htBestValCache, _htWarnNameCache, _htWarnValCache, _htSubsCache, _htAdvCache;
        private readonly string[] _htHomeCache = new string[4], _htNameCache = new string[4], _htAwayCache = new string[4];
        private readonly int[] _htPctCache = { -2, -2, -2, -2 };

        private long _htTicks, _htTicksMax, _htFrames, _htUpdates, _htShownFrames;
        private double _htCreateMs = -1;

        private void TickInFmHt()
        {
            if (_htBroken) return;
            if (!_htOn) { if (_htObject != null) HideInFmHt("off"); return; }

            var now = DateTime.UtcNow;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _htFrames++;
                var card = LiveMatch.CardNow;
                if (_open || card == null || !IsHalfTimePeriod(card.Value.Period))
                {
                    if (_htObject != null) HideInFmHt(_open ? "recap panel open" : card == null ? "no live match" : "second half");
                    return;
                }

                string htMk = OverlayMatchKey;
                if (_moveOn && _mvHt.IsClosed(htMk)) { if (_htObject != null) HideInFmHt("closed for match"); return; }
                if (_moveOn && _htObject != null) _mvHt.Tick(this, htMk, true, _htCloseForMatch ??= () => HideInFmHt("closed for match"));
                if (_htObject != null) _htShownFrames++;
                if (now < _htNextLook && _htObject != null) return;
                _htNextLook = now.AddSeconds(1);

                if (InFmStatsHeld) return; // do not reveal ratings or advice on a delayed half-time goal
                if (_htObject == null) BuildInFmHt();
                if (_htCard != null && !(_moveOn && _mvHt.HasCustomPos))
                {
                    float r = RightBesidePp(PpPx(HtRightX), _htCard.style.width.value.value);
                    if (Math.Abs(r - _htRightNow) > 0.5f) { _htRightNow = r; _htCard.style.right = new StyleLength(r); }
                }
                RefreshInFmHt(HoldForSpoiler(now, card.Value), LiveMatch.MatchNow);
            }
            catch (Exception e)
            {
                _htBroken = true;
                try { Plugin.L.LogWarning("In-FM ht (lab) switched off for this session after an error: " + e.Message); } catch (Exception) { }
                HideInFmHt("error");
            }
            finally
            {
                try
                {
                    long spent = Stopwatch.GetTimestamp() - t0;
                    _htTicks += spent;
                    if (spent > _htTicksMax) _htTicksMax = spent;
                    LogInFmHtMinute(now);
                }
                catch (Exception) { }
            }
        }

        private void RefreshInFmHt(
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c,
            LiveMatch.Detail d)
        {
            var look = ResultLook;
            Color clubEdge = look.ResolveClubEdge(Set51.Club(TryGetOurClubColor() ?? look.ClubEdge));
            _htCard.style.borderTopColor = new StyleColor(clubEdge);

            int hs = Whole(c.Hs), @as = Whole(c.As);
            SetHtText(_htHeadScore, ref _htHeadScoreCache, ShortClub(c.Home) + " " + ScoreText(hs) + " – " + ScoreText(@as) + " " + ShortClub(c.Away));

            Color ownBar = look.Id == "muk" ? Set51.Gold : clubEdge;
            Color homeBar = c.MineHome ? ownBar : look.OpponentEdge, awayBar = c.MineHome ? look.OpponentEdge : ownBar;
            int shownStats = 0;
            for (int i = 0; i < HtStatDefs.Length; i++)
            {
                var def = HtStatDefs[i];
                var stat = HtStatOf(d, i);
                if (!stat.Any)
                {
                    SetHtDisplay(_htStatRows[i], false);
                    continue;
                }
                shownStats++;
                SetHtDisplay(_htStatRows[i], true);
                SetHtText(_htStatName[i], ref _htNameCache[i], def.Label);
                SetHtText(_htStatHome[i], ref _htHomeCache[i], StatSide(stat, true));
                SetHtText(_htStatAway[i], ref _htAwayCache[i], StatSide(stat, false));
                _htStatHome[i].style.color = new StyleColor(c.MineHome && stat.HomeLead ? look.Accent : look.Text);
                _htStatAway[i].style.color = new StyleColor(!c.MineHome && stat.AwayLead ? look.Accent : look.Text);
                _htBarHome[i].style.backgroundColor = new StyleColor(homeBar);
                _htBarAway[i].style.backgroundColor = new StyleColor(awayBar);

                int hPct = HtBarPercent(stat);
                if (_htPctCache[i] != hPct)
                {
                    _htPctCache[i] = hPct;
                    _htBarHome[i].style.width = new StyleLength(new Length(hPct < 0 ? 0 : hPct, LengthUnit.Percent));
                    _htBarAway[i].style.width = new StyleLength(new Length(hPct < 0 ? 0 : 100 - hPct, LengthUnit.Percent));
                }
            }
            SetHtDisplay(_htStatsSep, shownStats > 0);

            PickHtPlayers(d == null ? null : (c.MineHome ? d.hMen : d.aMen), out var best, out var warn);
            SetHtDisplay(_htMenSep, best != null || warn != null || d?.qsSubs != null);
            SetHtDisplay(_htBestRow, best != null);
            if (best != null) { SetHtText(_htBestName, ref _htBestNameCache, InitName(best.name)); SetHtText(_htBestVal, ref _htBestValCache, FormatHtMan(best, false)); }
            SetHtDisplay(_htWarnRow, warn != null);
            if (warn != null) { SetHtText(_htWarnName, ref _htWarnNameCache, InitName(warn.name)); SetHtText(_htWarnVal, ref _htWarnValCache, FormatHtMan(warn, true)); }
            SetHtDisplay(_htSubsRow, d?.qsSubs != null);
            if (d?.qsSubs != null)
            {
                string subsLine = d.qsStops != null
                    ? "남은 교체  " + ScoreText(d.qsSubs.Value) + "명 · 기회 " + ScoreText(d.qsStops.Value) + "회"
                    : "남은 교체  " + ScoreText(d.qsSubs.Value) + "명";
                SetHtText(_htSubsText, ref _htSubsCache, subsLine);
            }

            string adv = InFmExtraOn("htadvice") ? HtAdvice(c, d, warn) : "";
            SetHtDisplay(_htAdvRow, adv.Length > 0);
            if (adv.Length > 0 && adv != _htAdvCache) Plugin.L.LogInfo("In-FM ht (lab): advice '" + adv + "'.");
            SetHtText(_htAdvText, ref _htAdvCache, adv);
        }

        // htadvice-v1: our side vs theirs at HT. Never a win chance, only what to watch in the second half.
        private static string HtAdvice((string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c,
            LiveMatch.Detail d, LiveMatch.Man warn)
        {
            try
            {
                int hs = Whole(c.Hs), @as = Whole(c.As);
                if (hs < 0 || @as < 0) return "";
                int us = c.MineHome ? hs : @as, them = c.MineHome ? @as : hs;
                var ourS = c.MineHome ? d?.hStats : d?.aStats; var theirS = c.MineHome ? d?.aStats : d?.hStats;
                var xg = LiveMatch.ReadStat(ourS, theirS, "ExpectedGoals");
                var shots = LiveMatch.ReadStat(ourS, theirS, "TotalShots", "Shots");
                // Compare complete pairs only. Home is our side for this lookup.
                int flow = xg.Both ? (xg.Home - xg.Away >= 0.4 ? 1 : xg.Away - xg.Home >= 0.4 ? -1 : 0)
                         : shots.Both ? (shots.Home - shots.Away >= 4 ? 1 : shots.Away - shots.Home >= 4 ? -1 : 0) : 0;
                string yellow = warn != null && warn.yellow ? ShortPerson(warn.name) : null;
                if (us > them)
                    return flow < 0 ? "앞서 있지만 기회는 상대가 더 많아요. 라인을 지키고 역습을 노리세요."
                         : us - them >= 2 ? "여유 있게 앞서 있어요. 체력 떨어진 선수부터 바꿔 주세요."
                         : "리드 유지 중이에요. 지금 흐름 그대로 가면 됩니다.";
                if (us < them)
                    return flow > 0 ? "기회는 우리가 더 많아요. 마무리만 되면 따라갑니다."
                         : flow < 0 ? "밀리고 있어요. 공격 숫자를 늘리거나 교체로 흐름을 바꿔 보세요."
                         : "한 골 차이예요. 공격 쪽 교체 한 장을 생각해 보세요.";
                if (flow > 0) return "우리가 더 몰아붙이고 있어요. 한 골이면 됩니다.";
                if (flow < 0) return "상대가 더 위협적이에요. 일단 실점부터 막으세요.";
                if (yellow != null) return "팽팽해요. 경고 받은 " + yellow + "의 퇴장 위험을 조심하세요.";
                return "팽팽한 흐름이에요. 교체 한 장으로 흐름을 바꿔 볼 만해요.";
            }
            catch (Exception) { return ""; }
        }

        private static LiveMatch.StatSnap HtStatOf(LiveMatch.Detail d, int i)
        {
            var def = HtStatDefs[i];
            return LiveMatch.ReadStat(d?.hStats, d?.aStats, def.Key1, def.Key2, (byte)(def.Kind == 1 ? 2 : 0), def.Kind == 2);
        }

        // Negative means no comparison. Do not paint an advantage when one side is missing.
        private static int HtBarPercent(in LiveMatch.StatSnap s) =>
            !s.Both || s.Home + s.Away <= 0 ? -1 :
            Mathf.Clamp(Mathf.RoundToInt((float)(100 * s.Home / (s.Home + s.Away))), 0, 100);

        private static void PickHtPlayers(List<LiveMatch.Man> men, out LiveMatch.Man best, out LiveMatch.Man warn)
        {
            best = warn = null;
            if (men == null) return;
            double bestR = -1;
            for (int i = 0; i < men.Count; i++)
            {
                var m = men[i];
                if (m != null && !string.IsNullOrWhiteSpace(m.name) && m.rating is double r && r > bestR && r > 0) { bestR = r; best = m; }
            }
            int worst = int.MaxValue;
            for (int i = 0; i < men.Count; i++)
            {
                var m = men[i];
                if (m == null || string.IsNullOrWhiteSpace(m.name) || m.red || m.gone == true || m.off.HasValue) continue;
                if (ReferenceEquals(m, best) && men.Count > 1) continue;
                if (!m.yellow && !m.cond.HasValue) continue;
                int score = (m.cond ?? 100) - (m.yellow ? 25 : 0);
                if (score < worst) { worst = score; warn = m; }
            }
        }

        private static string FormatHtMan(LiveMatch.Man m, bool showCard)
        {
            string r = m.rating is double rv && rv > 0 ? rv.ToString("0.0", CultureInfo.InvariantCulture) : "—";
            string c = m.cond.HasValue ? m.cond.Value.ToString(CultureInfo.InvariantCulture) + "%" : "—";
            return showCard && m.yellow ? "경고 · " + r + " · " + c : r + " · " + c;
        }

        private void BuildInFmHt()
        {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFmHt", 2.3f, out var own);
            _htObject = host; _htSettings = own;
            root.pickingMode = PickingMode.Ignore;
            var look = ResultLook;

            _htCard = new VisualElement { pickingMode = PickingMode.Ignore };
            _htCard.style.position = new StyleEnum<Position>(Position.Absolute);
            float u = PpPx(1f);
            float fs = Mathf.Max(14f * u, 11.5f / PpPanelScale());
            bool stock = look.Id == "muk";
            _htCard.style.right = new StyleLength(_htRightNow = HtRightX * u);
            _htCard.style.top = new StyleLength(HtTopY * u);
            _htCard.style.width = new StyleLength(HtWidth * u);
            _htCard.style.maxWidth = new StyleLength(380f * u);
            _htCard.style.backgroundColor = new StyleColor(new Color(look.Bg.r, look.Bg.g, look.Bg.b, 1f));
            Set51.Frame(_htCard, look.ResolveClubEdge(Set51.Club(TryGetOurClubColor() ?? look.ClubEdge)), u);
            if (_clip) _htCard.style.overflow = _hidden;

            var head = MakeHtRow();
            head.style.backgroundColor = new StyleColor(stock ? Set51.Head : look.Head);
            head.style.flexShrink = new StyleFloat(0f);
            Pad(head, 11f * u, 7f * u);
            _htHeadTag = GoalLabel("전반 종료", fs, look.Light ? Color.white : Set51.Ink, bold: true);
            _htHeadTag.style.backgroundColor = new StyleColor(look.Accent);
            _htHeadTag.style.flexShrink = new StyleFloat(0f);
            Pad(_htHeadTag, 7f * u, 2f * u);
            Round(_htHeadTag, 4f * u);
            _htHeadScore = GoalLabel("", Mathf.Max(fs, 16f * u), look.Text, bold: true);
            _htHeadScore.style.marginLeft = new StyleLength(8f * u);
            _htHeadScore.style.minWidth = new StyleLength(0f);
            _htHeadScore.style.flexGrow = _htHeadScore.style.flexShrink = new StyleFloat(1f);
            _htHeadScore.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight);
            head.Add(_htHeadTag); head.Add(_htHeadScore);
            _htBody = new VisualElement { pickingMode = PickingMode.Ignore };
            _htBody.style.flexGrow = _htBody.style.flexShrink = new StyleFloat(1f);
            Pad(_htBody, 12f * u, 8f * u);
            if (_moveOn) _mvHt.AttachHeader(this, head, _htCard, _htCard, look, true, HtRightX, HtTopY, HtWidth * u, f => { if (_htBody != null) _htBody.style.display = new StyleEnum<DisplayStyle>(f ? DisplayStyle.None : DisplayStyle.Flex); });
            _htCard.Add(head);
            _htBody.Add(_htStatsSep = MakeHtSep(look));
            _htStatsSep.style.marginTop = _htStatsSep.style.marginBottom = new StyleLength(0f);

            for (int i = 0; i < 4; i++)
            {
                var wrap = new VisualElement { pickingMode = PickingMode.Ignore };
                wrap.style.marginTop = new StyleLength(i == 0 ? 0f : 6f * u);
                wrap.style.flexGrow = new StyleFloat(1f);
                wrap.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                var nums = MakeHtRow();
                Try(() => nums.style.justifyContent = new StyleEnum<Justify>(Justify.SpaceBetween));
                nums.Add(_htStatHome[i] = GoalLabel("", Mathf.Max(fs, 16f * u), look.Text, bold: true));
                nums.Add(_htStatName[i] = GoalLabel("", fs, look.Dim, bold: false));
                nums.Add(_htStatAway[i] = GoalLabel("", Mathf.Max(fs, 16f * u), look.Text, bold: true));

                var track = MakeHtRow();
                track.style.height = new StyleLength(4f * u);
                track.style.marginTop = new StyleLength(2f * u);
                _htBarHome[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                _htBarHome[i].style.height = new StyleLength(4f * u);
                _htBarHome[i].style.marginRight = new StyleLength(2f * u);
                _htBarHome[i].style.flexShrink = new StyleFloat(1f);
                _htBarAway[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                _htBarAway[i].style.height = new StyleLength(4f * u);
                _htBarAway[i].style.flexShrink = new StyleFloat(1f);
                Round(_htBarHome[i], 2f * u); Round(_htBarAway[i], 2f * u);
                track.Add(_htBarHome[i]); track.Add(_htBarAway[i]);

                wrap.Add(nums); wrap.Add(track);
                _htBody.Add(_htStatRows[i] = wrap);
                _htHomeCache[i] = _htNameCache[i] = _htAwayCache[i] = null;
                _htPctCache[i] = -2;
            }

            _htBody.Add(_htMenSep = MakeHtSep(look));
            _htBody.Add(_htBestRow = BuildHtPersonRow(look, "최고", stock ? Set51.Mint : look.Accent, out _htBestTag, out _htBestName, out _htBestVal, 0f));
            _htBody.Add(_htWarnRow = BuildHtPersonRow(look, "주의", look.CancelEdge, out _htWarnTag, out _htWarnName, out _htWarnVal, 4f * u));

            _htSubsRow = MakeHtRow();
            _htSubsRow.style.marginTop = new StyleLength(6f * u);
            _htSubsRow.Add(_htSubsText = GoalLabel("", fs, look.Dim, bold: false));
            _htBody.Add(_htSubsRow);
            // htadvice-v1 (jacob 12-14 '넣어바'): one 비서 line for the second half, rule-based from the HT numbers. Off word '-htadvice'.
            _htAdvRow = MakeHtRow();
            _htAdvRow.style.marginTop = new StyleLength(6f * u);
            _htAdvRow.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
            _htAdvRow.style.backgroundColor = new StyleColor(stock ? Set51.Sub : look.Cell);
            _htAdvRow.style.borderLeftWidth = new StyleFloat(3f * u);
            _htAdvRow.style.borderLeftColor = new StyleColor(look.Accent);
            Round(_htAdvRow, 4f * u); Pad(_htAdvRow, 8f * u, 5f * u);
            var advTag = GoalLabel("비서", fs, look.Accent, bold: true);
            advTag.style.marginRight = new StyleLength(8f * u);
            advTag.style.flexShrink = new StyleFloat(0f);
            _htAdvText = GoalLabel("", fs, look.Text, bold: false);
            _htAdvText.style.minWidth = new StyleLength(0f);
            _htAdvText.style.flexGrow = _htAdvText.style.flexShrink = new StyleFloat(1f);
            _htAdvText.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
            _htAdvRow.Add(advTag); _htAdvRow.Add(_htAdvText);
            SetHtDisplay(_htAdvRow, false);
            _htBody.Add(_htAdvRow);
            _htCard.Add(_htBody);

            root.Add(_htCard);
            _htHeadScoreCache = _htBestNameCache = _htBestValCache = _htWarnNameCache = _htWarnValCache = _htSubsCache = _htAdvCache = null;
            _htCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM ht (lab): built inside FM in {_htCreateMs:0.0} ms, {how}.");
        }

        private VisualElement BuildHtPersonRow(InFmLook look, string tag, Color tagColor, out Label tagLbl, out Label nameLbl, out Label valLbl, float top)
        {
            var row = MakeHtRow();
            row.style.marginTop = new StyleLength(top);
            float u = PpPx(1f), fs = Mathf.Max(14f * u, 11.5f / PpPanelScale());
            row.style.backgroundColor = new StyleColor(look.Id == "muk" ? Set51.Cell : look.CloseBg);
            Round(row, 4f * u); Pad(row, 6f * u, 4f * u);
            tagLbl = GoalLabel(tag, fs, look.Light ? Color.white : Set51.Ink, bold: true);
            tagLbl.style.backgroundColor = new StyleColor(tagColor);
            Round(tagLbl, 3f * u); Pad(tagLbl, 6f * u, u);
            tagLbl.style.marginRight = new StyleLength(8f * u);
            tagLbl.style.flexShrink = new StyleFloat(0f);
            nameLbl = GoalLabel("", fs, look.Text, bold: true);
            nameLbl.style.minWidth = new StyleLength(0f);
            nameLbl.style.flexGrow = nameLbl.style.flexShrink = new StyleFloat(1f);
            valLbl = GoalLabel("", fs, tagColor, bold: true);
            valLbl.style.marginLeft = new StyleLength(8f * u);
            valLbl.style.flexShrink = new StyleFloat(0f);
            row.Add(tagLbl); row.Add(nameLbl); row.Add(valLbl);
            return row;
        }

        private static VisualElement MakeHtRow()
        {
            var r = new VisualElement { pickingMode = PickingMode.Ignore };
            r.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            r.style.alignItems = new StyleEnum<Align>(Align.Center);
            return r;
        }

        private static VisualElement MakeHtSep(InFmLook look)
        {
            var s = new VisualElement { pickingMode = PickingMode.Ignore };
            s.style.height = new StyleLength(PpPx(1f)); s.style.marginTop = s.style.marginBottom = new StyleLength(PpPx(7f));
            s.style.backgroundColor = new StyleColor(look.Divider);
            return s;
        }

        private static void SetHtDisplay(VisualElement el, bool show)
        {
            if (el == null) return;
            var want = show ? DisplayStyle.Flex : DisplayStyle.None;
            if (el.style.display != want) el.style.display = new StyleEnum<DisplayStyle>(want);
        }

        private void SetHtText(Label label, ref string cache, string value)
        {
            value ??= ""; if (value == cache) return;
            cache = value; label.text = NoEmoji(value); _htUpdates++;
        }

        private void HideInFmHt(string why)
        {
            bool had = _htObject != null;
            try { if (_htObject != null) UnityEngine.Object.Destroy(_htObject); } catch (Exception) { }
            try { if (_htSettings != null) UnityEngine.Object.Destroy(_htSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM ht (lab): removed (" + why + ").");
            _htObject = null; _htSettings = null;
            _mvHt.Detach(); _htCard = _htBody = _htStatsSep = _htMenSep = _htBestRow = _htWarnRow = _htSubsRow = _htAdvRow = null;
            _htHeadTag = _htHeadScore = _htBestTag = _htBestName = _htBestVal = _htWarnTag = _htWarnName = _htWarnVal = _htSubsText = _htAdvText = null;
            for (int i = 0; i < 4; i++) { _htStatRows[i] = _htBarHome[i] = _htBarAway[i] = null; _htStatHome[i] = _htStatName[i] = _htStatAway[i] = null; }
            _htNextLook = DateTime.MinValue;
        }

        private void LogInFmHtMinute(DateTime now)
        {
            if (_htLogAt == DateTime.MinValue) { _htLogAt = now; return; }
            if ((now - _htLogAt).TotalSeconds < 60) return;
            if (_htOn && _htFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM ht (lab) last minute: frames {_htFrames}, shown {_htShownFrames}, text updates {_htUpdates}, " +
                    $"our work avg {_htTicks * 1e6 / f / _htFrames:0.0} µs/frame, worst {_htTicksMax * 1000.0 / f:0.00} ms, build {(_htCreateMs < 0 ? "-" : _htCreateMs.ToString("0.0"))} ms.");
            }
            _htLogAt = now; _htTicks = _htTicksMax = _htFrames = _htUpdates = _htShownFrames = 0;
        }
    }
}
