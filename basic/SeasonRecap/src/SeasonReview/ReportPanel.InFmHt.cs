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

        private VisualElement _htHead, _htStats, _htGroundMark;
        private Label _htStamp, _htComp, _htHome, _htScore, _htAway, _htAdvTag;
        private string _htCompCache, _htHomeClub, _htScoreCache, _htAwayClub;
        private bool _htMineHome;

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
                if (_sevenId != null && (_mvHt.IsClosed(htMk) || (_htObject != null && _mvHt.Folded))) return;
                if (_htObject != null) _htShownFrames++;
                if (now < _htNextLook && _htObject != null) return;
                _htNextLook = now.AddSeconds(1);

                if (InFmStatsHeld) return; // do not reveal ratings or advice on a delayed half-time goal
                if (_htObject == null)
                {
                    if (R3KickHold()) return;
                    BuildInFmHt();
                }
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
            _htMineHome = c.MineHome;
            int hs = Whole(c.Hs), @as = Whole(c.As);
            string score = ScoreText(hs) + " – " + ScoreText(@as);
            string home = ShortClub(c.Home), away = ShortClub(c.Away);
            SetHtText(_htComp, ref _htCompCache, d?.comp);
            SetHtText(_htHome, ref _htHomeClub, home);
            SetHtText(_htAway, ref _htAwayClub, away);
            SetHtText(_htScore, ref _htScoreCache, score);
            SetHtText(_htHeadScore, ref _htHeadScoreCache, home + " " + score + " " + away);

            Color ownBar = look.Accent;
            bool ground = look.Id == "g";
            Color other = ground || look.Broadcast7 ? ChartOpponent(look) : look.Muted;
            Color homeBar = c.MineHome ? ownBar : other, awayBar = c.MineHome ? other : ownBar;
            int proof = InFmExtraOn("htadvice") ? HtEvidence(d) : -1;
            int shownStats = 0;
            for (int i = 0; i < HtStatDefs.Length; i++)
            {
                var def = HtStatDefs[i];
                var stat = HtStatOf(d, i);
                if (!stat.Any && !ground)
                {
                    SetHtDisplay(_htStatRows[i], false);
                    continue;
                }
                shownStats++;
                SetHtDisplay(_htStatRows[i], true);
                _htStatName[i].style.backgroundColor = new StyleColor(i == proof ? look.Accent : Color.clear);
                _htStatName[i].style.color = new StyleColor(i == proof ? look.OnAccent : look.Dim);
                string caption = ground && !stat.Any ? def.Label + " · 기록 대기" : def.Label;
                if (look.Broadcast7) caption = ChartStatGap(stat, ShortenLookBStatLabel(def.Label), compact: true);
                SetHtText(_htStatName[i], ref _htNameCache[i], caption);
                SetHtText(_htStatHome[i], ref _htHomeCache[i], ground && !stat.Any ? "" : StatSide(stat, true));
                SetHtText(_htStatAway[i], ref _htAwayCache[i], ground && !stat.Any ? "" : StatSide(stat, false));
                _htStatHome[i].style.color = new StyleColor(c.MineHome && stat.HomeLead ? look.Accent : look.Text);
                _htStatAway[i].style.color = new StyleColor(!c.MineHome && stat.AwayLead ? look.Accent : look.Text);
                _htBarHome[i].style.backgroundColor = new StyleColor(homeBar);
                _htBarAway[i].style.backgroundColor = new StyleColor(awayBar);

                GroundBarPair(_htBarHome[i], _htBarAway[i], stat, ref _htPctCache[i]);
            }
            SetHtDisplay(_htStats, shownStats > 0);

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

            string adv = InFmExtraOn("htadvice") ? HtAdvice(d, proof, c.MineHome) : "";
            SetHtDisplay(_htAdvRow, adv.Length > 0);
            if (adv.Length > 0 && adv != _htAdvCache) Plugin.L.LogInfo("In-FM ht (lab): advice '" + adv + "'.");
            SetHtText(_htAdvText, ref _htAdvCache, adv);
        }

        // Same precedence as the report. Keep the displayed numbers in home/away order.
        private static readonly int[] HtProofOrder = { 2, 1, 0, 3 }; // xG, on target, shots, possession
        private static int HtEvidence(LiveMatch.Detail d)
        {
            for (int n = 0; n < HtProofOrder.Length; n++)
            {
                int i = HtProofOrder[n];
                var pair = HtStatOf(d, i);
                if (pair.Both && pair.Home >= 0 && pair.Away >= 0) return i;
            }
            return -1;
        }

        private static string HtAdvice(LiveMatch.Detail d, int proof, bool mineHome)
        {
            if (proof < 0) return "양 팀 기록이 들어오면 전반을 비교해요";
            var pair = HtStatOf(d, proof);
            string us = StatSide(pair, mineHome), them = StatSide(pair, !mineHome);
            string verdict = us == them ? "동일" : (pair.Home > pair.Away) == mineHome ? "우리 우세" : "상대 우세";
            return HtStatDefs[proof].Label + " · 우리 " + us + " / 상대 " + them + " · " + verdict;
        }

        private static LiveMatch.StatSnap HtStatOf(LiveMatch.Detail d, int i)
        {
            var def = HtStatDefs[i];
            return LiveMatch.ReadStat(d?.hStats, d?.aStats, def.Key1, def.Key2, (byte)(def.Kind == 1 ? 2 : 0), def.Kind == 2);
        }

        // Compare the rounded values the reader actually sees. A percentage
        // difference is in points. Keep the original sides on very narrow rows.
        private static string ChartStatGap(in LiveMatch.StatSnap pair, string label, bool compact = false)
        {
            if (!pair.Both || pair.Home < 0 || pair.Away < 0 || label.Length > 3 ||
                !double.IsFinite(pair.Home) || !double.IsFinite(pair.Away)) return label;
            double h = Math.Round(pair.Home, pair.Decimals), a = Math.Round(pair.Away, pair.Decimals);
            double gap = Math.Abs(h - a);
            if (gap >= 1000 || (compact && (pair.Decimals > 0 || gap >= 100))) return label;
            return label + " 차" + FormatStatNumber(gap, pair.Decimals, false) + (pair.Percent ? "p" : "");
        }

        // The same scale in the live board, halftime, result and recap.
        // Each side starts at centre. Missing readings and 0 vs 0 have no fill.
        private static (float Home, float Away) ChartExtents(in LiveMatch.StatSnap pair)
        {
            if (!pair.Both || pair.Home < 0 || pair.Away < 0) return default;
            double high = Math.Max(pair.Home, pair.Away);
            if (!(high > 0) || !double.IsFinite(high)) return default;
            return ((float)(pair.Home / high), (float)(pair.Away / high));
        }

        private static Color ChartOpponent(InFmLook look) => look.Broadcast7 ? look.Assist : look.OpponentEdge;

        private static void GroundBarPair(VisualElement home, VisualElement away, in LiveMatch.StatSnap stat, ref int cache) =>
            ChartPair(home, away, ChartExtents(stat), ref cache);

        private static void ChartPair(VisualElement home, VisualElement away, (float Home, float Away) extent, ref int cache)
        {
            // Hundredths of a percentage point, reserving 2% for the centre gap.
            int h = Mathf.RoundToInt(extent.Home * 4900f), a = Mathf.RoundToInt(extent.Away * 4900f);
            int key = 4901 * h + a;
            if (key == cache) return;
            cache = key;
            home.style.position = away.style.position = Position.Absolute;
            home.style.left = new StyleLength(Length.Percent(49f - h / 100f));
            away.style.left = new StyleLength(Length.Percent(51f));
            home.style.width = new StyleLength(Length.Percent(h / 100f));
            away.style.width = new StyleLength(Length.Percent(a / 100f));
        }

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
            string value = m.rating is double rv && rv > 0 ? rv.ToString("0.0", CultureInfo.InvariantCulture) : "";
            if (m.cond.HasValue) value += (value.Length > 0 ? " · " : "") + m.cond.Value.ToString(CultureInfo.InvariantCulture) + "%";
            if (m.shots > 0 && m.onTarget >= 0 && m.onTarget <= m.shots && !(showCard && m.yellow))
                value += (value.Length > 0 ? " · " : "") + $"유효 {m.onTarget}/{m.shots}";
            return showCard && m.yellow ? (value.Length > 0 ? "경고 · " + value : "경고") : value;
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

            _htCard.style.right = new StyleLength(_htRightNow = HtRightX * u);
            _htCard.style.top = new StyleLength(HtTopY * u);
            _htCard.style.width = new StyleLength(HtWidth * u);
            _htCard.style.maxWidth = new StyleLength(380f * u);
            if (_clip) _htCard.style.overflow = _hidden;

            var head = _htHead = MakeHtRow();
            head.style.flexShrink = new StyleFloat(0f);
            head.style.paddingRight = new StyleLength(9f * u);
            _htStamp = GoalLabel("HT", Mathf.Max(fs, 17f * u), look.OnAccent, bold: true);
            _htStamp.style.flexShrink = new StyleFloat(0f);
            Pad(_htStamp, 10f * u, 7f * u);
            head.Add(_htStamp);
            _htHeadTag = GoalLabel("전반 종료", fs, look.HeadText, bold: true);
            _htHeadTag.style.flexShrink = new StyleFloat(0f);
            _htHeadTag.style.marginLeft = new StyleLength(8f * u);
            _htHeadScore = GoalLabel("", fs, look.HeadText, bold: true);
            _htHeadScore.style.marginLeft = new StyleLength(8f * u);
            _htHeadScore.style.minWidth = new StyleLength(0f);
            _htHeadScore.style.flexGrow = _htHeadScore.style.flexShrink = new StyleFloat(1f);
            _htHeadScore.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight);
            _htComp = GoalLabel("", fs, look.HeadText, bold: false);
            _htComp.style.marginLeft = new StyleLength(8f * u);
            _htComp.style.minWidth = new StyleLength(0f);
            _htComp.style.flexGrow = _htComp.style.flexShrink = new StyleFloat(1f);
            _htComp.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight);
            head.Add(_htHeadTag); head.Add(_htComp); head.Add(_htHeadScore);
            SetHtDisplay(_htHeadScore, false);
            _htBody = new VisualElement { pickingMode = PickingMode.Ignore };
            _htBody.style.flexGrow = _htBody.style.flexShrink = new StyleFloat(1f);
            Pad(_htBody, 12f * u, 8f * u);
            if (_moveOn) _mvHt.AttachHeader(this, head, _htCard, _htCard, look, true, HtRightX, HtTopY, HtWidth * u, folded =>
            {
                SetHtDisplay(_htBody, !folded);
                SetHtDisplay(_htComp, !folded);
                SetHtDisplay(_htHeadScore, folded);
                SetHtDisplay(_htHeadTag, !folded);
            });
            _htCard.Add(head);
            _htCard.Add(_htStatsSep = MakeHtSep(look));
            _htStatsSep.style.marginTop = new StyleLength(1f * u);
            _htStatsSep.style.marginBottom = new StyleLength(0f);
            var score = MakeHtRow();
            _htHome = GoalLabel("", fs, look.Text, bold: true);
            _htAway = GoalLabel("", fs, look.Text, bold: true);
            _htHome.style.flexBasis = _htAway.style.flexBasis = new StyleLength(0f);
            _htHome.style.minWidth = _htAway.style.minWidth = new StyleLength(0f);
            _htHome.style.flexGrow = _htAway.style.flexGrow = new StyleFloat(1f);
            _htHome.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight);
            _htAway.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleLeft);
            AllowWrap(_htHome); AllowWrap(_htAway);
            _htScore = GoalLabel("", Mathf.Max(fs * 1.3f, 23f * u), look.Accent, bold: true);
            _htScore.style.flexShrink = new StyleFloat(0f);
            Pad(_htScore, 10f * u, 0f);
            score.Add(_htHome); score.Add(_htScore); score.Add(_htAway);
            _htBody.Add(score);

            // Retain all four measurements. Two columns collapse to one when dragged narrow.
            _htStats = MakeHtRow();
            _htStats.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
            _htStats.style.marginTop = new StyleLength(6f * u);
            _htBody.Add(_htStats);

            for (int i = 0; i < 4; i++)
            {
                var wrap = new VisualElement { pickingMode = PickingMode.Ignore };
                wrap.style.flexBasis = new StyleLength(Length.Percent(50f));
                wrap.style.minWidth = new StyleLength(9.4f * fs);
                Pad(wrap, 6f * u, 3f * u);
                wrap.style.flexGrow = new StyleFloat(1f);
                wrap.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                var nums = MakeHtRow();
                Try(() => nums.style.justifyContent = new StyleEnum<Justify>(Justify.SpaceBetween));
                nums.Add(_htStatHome[i] = GoalLabel("", Mathf.Max(fs, 16f * u), look.Text, bold: true));
                nums.Add(_htStatName[i] = GoalLabel("", fs, look.Dim, bold: false));
                nums.Add(_htStatAway[i] = GoalLabel("", Mathf.Max(fs, 16f * u), look.Text, bold: true));

                var track = MakeHtRow();
                track.style.height = new StyleLength(6f * u);
                track.style.marginTop = new StyleLength(2f * u);
                _htBarHome[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                _htBarHome[i].style.height = new StyleLength(6f * u);
                _htBarHome[i].style.flexShrink = new StyleFloat(1f);
                _htBarAway[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                _htBarAway[i].style.height = new StyleLength(6f * u);
                _htBarAway[i].style.flexShrink = new StyleFloat(1f);
                Round(_htBarHome[i], 2f * u); Round(_htBarAway[i], 2f * u);
                track.Add(_htBarHome[i]); track.Add(_htBarAway[i]);

                wrap.Add(nums); wrap.Add(track);
                _htStats.Add(_htStatRows[i] = wrap);
                _htHomeCache[i] = _htNameCache[i] = _htAwayCache[i] = null;
                _htPctCache[i] = -2;
            }

            _htBody.Add(_htMenSep = MakeHtSep(look));
            _htBody.Add(_htBestRow = BuildHtPersonRow(look, "최고", look.Accent, out _htBestTag, out _htBestName, out _htBestVal, 0f));
            _htBody.Add(_htWarnRow = BuildHtPersonRow(look, "주의", look.CancelEdge, out _htWarnTag, out _htWarnName, out _htWarnVal, 4f * u));

            _htSubsRow = MakeHtRow();
            _htSubsRow.style.marginTop = new StyleLength(6f * u);
            _htSubsRow.Add(_htSubsText = GoalLabel("", fs, look.Dim, bold: false));
            _htBody.Add(_htSubsRow);
            // htadvice-v1 (jacob 12-14 '넣어바'): one 비서 line for the second half, rule-based from the HT numbers. Off word '-htadvice'.
            _htAdvRow = MakeHtRow();
            _htAdvRow.style.marginTop = new StyleLength(6f * u);
            _htAdvRow.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
            _htAdvRow.style.backgroundColor = new StyleColor(look.Cell);
            _htAdvRow.style.borderLeftWidth = new StyleFloat(3f * u);
            _htAdvRow.style.borderLeftColor = new StyleColor(look.Accent);
            Round(_htAdvRow, 4f * u); Pad(_htAdvRow, 8f * u, 5f * u);
            var advTag = _htAdvTag = GoalLabel("비서", fs, look.Accent, bold: true);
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

            PaintHtLook(look);
            root.Add(_htCard);
            _htCompCache = _htHomeClub = _htScoreCache = _htAwayClub = null;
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
            AllowWrap(nameLbl);
            nameLbl.style.flexGrow = nameLbl.style.flexShrink = new StyleFloat(1f);
            valLbl = GoalLabel("", fs, tagColor, bold: true);
            valLbl.style.marginLeft = new StyleLength(8f * u);
            valLbl.style.flexShrink = new StyleFloat(0f);
            row.Add(tagLbl); row.Add(nameLbl); row.Add(valLbl);
            return row;
        }

        // Only on build or a style change. A held score is never rebound here.
        private void PaintHtLook(InFmLook look)
        {
            float u = PpPx(1f);
            GroundHeader(ref _htGroundMark, _htHead, look, u);
            PaintResultFrame(_htCard, _htHead, _htStamp, look, u);
            PaintResultButtons(_htHead, look);
            _htHeadTag.style.color = _htHeadScore.style.color = _htComp.style.color = new StyleColor(look.HeadText);
            _htHome.style.color = _htAway.style.color = new StyleColor(look.Text);
            _htScore.style.color = new StyleColor(look.Accent);
            _htStatsSep.style.backgroundColor = new StyleColor(look.Id == "e" ? look.Text : Color.clear);
            _htStats.style.backgroundColor = new StyleColor(look.Id == "e" ? look.Bg : look.Cell);
            _htStats.style.borderTopWidth = _htStats.style.borderBottomWidth = new StyleFloat(look.Id == "e" ? u : 0f);
            _htStats.style.borderTopColor = _htStats.style.borderBottomColor = new StyleColor(look.Text);
            _htMenSep.style.backgroundColor = new StyleColor(look.Divider);
            for (int i = 0; i < HtStatDefs.Length; i++)
            {
                _htStatName[i].style.color = new StyleColor(look.Dim);
                _htStatHome[i].style.color = _htStatAway[i].style.color = new StyleColor(look.Text);
                _htBarHome[i].style.backgroundColor = new StyleColor(_htMineHome ? look.Accent : (look.Id == "g" || look.Broadcast7) ? ChartOpponent(look) : look.Muted);
                _htBarAway[i].style.backgroundColor = new StyleColor(!_htMineHome ? look.Accent : (look.Id == "g" || look.Broadcast7) ? ChartOpponent(look) : look.Muted);
            }
            _htBestRow.style.backgroundColor = _htWarnRow.style.backgroundColor = new StyleColor(look.Cell);
            _htBestName.style.color = _htWarnName.style.color = new StyleColor(look.Text);
            _htBestTag.style.color = _htWarnTag.style.color = new StyleColor(look.OnAccent);
            _htBestTag.style.backgroundColor = _htBestVal.style.color = new StyleColor(look.Accent);
            _htWarnTag.style.backgroundColor = _htWarnVal.style.color = new StyleColor(look.CancelEdge);
            _htSubsText.style.color = new StyleColor(look.Dim);
            _htAdvRow.style.backgroundColor = new StyleColor(look.Cell);
            _htAdvTag.style.color = _htAdvRow.style.borderLeftColor = new StyleColor(look.Accent);
            _htAdvText.style.color = new StyleColor(look.Text);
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
            _htHead = _htStats = _htGroundMark = null;
            _htStamp = _htComp = _htHome = _htScore = _htAway = _htAdvTag = null;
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
