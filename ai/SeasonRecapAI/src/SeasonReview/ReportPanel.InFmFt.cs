using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>infm-ft-v1 (LAB, default OFF): C#-only full-time result card inside FM27 (tc, top 150). ft-plus-v1 + ft-cup-v1: 600 px, two columns (goals + 리그 순위 or 다른 경기 결과 | MOM + 오늘의 3인).</summary>
    internal sealed partial class ReportPanel
    {
        private const float FtTopY = 150f, FtCardW = 600f, FtLeftW = 296f, FtGap = 10f;
        private const double FtHoldSeconds = 600.0;   // ft-stay-v1 (PC 12-14): stays until ×, the recap panel or 10 min
        private const int FtGoalRows = 5, FtStarRows = 3, FtTblRows = 5, FtOthRows = 6;
        internal static volatile bool InFmFtWanted;

        // ft-plus-v1 (lab, jacob 12-14 '경기후 팝업 내용 더 발전시켜봐', built by us not Gemini): one 600 px card, two columns.
        // Left: goals per side (club names on top) + 리그 순위 (kick-off place → now, 5 rows) or, after a cup match, 다른 경기 결과.
        // Right: MOM with face, 오늘의 3인 (our best three after the MOM, each with a short stat line). 경기 기록 bars dropped (FM's own screen). Everything is filled once per 0.5 s look from the
        // full-time read already in memory (no FM reads of our own); fps cost = the old card's.
        private GameObject _ftObject;
        private PanelSettings _ftSettings;
        private VisualElement _ftHolder, _ftCard, _ftGoalSec, _ftOthSec, _ftMomRow, _ftStarSec, _ftTblSec, _ftMomFaceBox, _ftMomFace;
        private Label _ftResBadge, _ftScoreLbl, _ftCompLbl, _ftMomName, _ftMomVal, _ftMomLine, _ftMomTag, _ftMomInit,  _ftTblLine, _ftPkLbl;
        // infm-ftsides-v1 (Gemini 21): goals per side with (P), own goals on the side that got them, assists, red cards
        internal readonly struct FtGoalRow { public readonly string Main, Assist; public FtGoalRow(string m, string a) { Main = m; Assist = a; } }
        private readonly List<FtGoalRow> _ftHomeList = new(8), _ftAwayList = new(8);
        private readonly List<string> _ftHomeReds = new(3), _ftAwayReds = new(3);
        private string _ftSidesSig;
        private readonly VisualElement[] _ftOthRows = new VisualElement[FtOthRows];
        private readonly Label[] _ftOthHome = new Label[FtOthRows], _ftOthScore = new Label[FtOthRows], _ftOthAway = new Label[FtOthRows];
        private readonly (string Home, string Hs, string As, string Away, bool Done)[] _ftOthBuf = new (string, string, string, string, bool)[FtOthRows];
        private readonly VisualElement[] _ftStarRows = new VisualElement[FtStarRows], _ftStarFace = new VisualElement[FtStarRows], _ftStarFaceBox = new VisualElement[FtStarRows];
        private readonly Label[] _ftStarName = new Label[FtStarRows], _ftStarLine = new Label[FtStarRows], _ftStarVal = new Label[FtStarRows], _ftStarInit = new Label[FtStarRows];
        private readonly VisualElement[] _ftTblRowEls = new VisualElement[FtTblRows];
        private readonly Label[] _ftTblPos = new Label[FtTblRows], _ftTblTeam = new Label[FtTblRows], _ftTblPl = new Label[FtTblRows], _ftTblGd = new Label[FtTblRows], _ftTblPts = new Label[FtTblRows];
        private readonly LiveMatch.TableRowSnap[] _ftTblBuf = new LiveMatch.TableRowSnap[FtTblRows];
        private readonly Dictionary<Label, string> _ftCache = new();
        private VisualElement _ftBody, _ftSidesHost;   // infm-move-v1: folds to the head row
        private Button _ftClose;
        private Il2CppSystem.Action _ftCloseHandler;
        private readonly List<object> _ftHover = new();
        private bool _ftHot, _ftLmbWasDown, _ftDismissAsk, _ftOn, _ftBroken, _ftActive, _ftTblLogged, _ftPkLogged;
        private DateTime _ftNextLook = DateTime.MinValue, _ftShownAt = DateTime.MinValue, _ftLogAt = DateTime.MinValue;
        private string _ftShownKey;
        private DateTime? _ftShownDay;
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

                if (!_moveBroken && _ftActive) _mvFt.Tick(this, _ftShownKey, _ftActive, DismissInFmFt);
                if (_open) { if (_ftActive) { Plugin.L.LogInfo("In-FM ft (lab): closed (recap panel open)."); DismissInFmFt(); } return; }
                if (_ftActive)
                {
                    if ((now - _ftShownAt).TotalSeconds >= (InFmCfg.HasJson ? (InFmCfg.GetInt("ft", "auto", 600) <= 0 ? 86400.0 : InFmCfg.GetInt("ft", "auto", 600)) : FtHoldSeconds)) { Plugin.L.LogInfo("In-FM ft (lab): closed (10 min)."); DismissInFmFt(); return; }
                    // ft-end-v1 (Fable R-2): a new game day or another live match ends the card
                    var gd = LiveHub.GameDate; var mn = LiveMatch.MatchNow;
                    string why = gd.HasValue && _ftShownDay.HasValue && gd.Value.Date != _ftShownDay.Value.Date ? "date change"
                        : mn != null && ((mn.date ?? "") + "|" + (mn.home ?? "") + "|" + (mn.away ?? "")) != _ftShownKey && !mn.done ? "new match" : null;
                    if (why != null) { Plugin.L.LogInfo("In-FM ft (lab): closed (" + why + ")."); DismissInFmFt(); return; }
                    _ftShownFrames++;
                }
                if (now < _ftNextLook) return;
                _ftNextLook = now.AddMilliseconds(500);

                var ft = LiveMatch.FullTimeNow;
                if (ft == null || ft.replay == "True" || !IsMatchFinished(ft.done, ft.period, ft.time)) return;
                if (_ifDelay > 0 && _ifDelay <= 30 && _igSeenAt != DateTime.MinValue && (now - _igSeenAt).TotalSeconds < _ifDelay) return;

                string key = (ft.date ?? "") + "|" + (ft.home ?? "") + "|" + (ft.away ?? "");
                if (!_moveBroken && _mvFt.IsClosed(key)) return;
                if (!_ftActive)
                {
                    if (key == _ftShownKey) return;
                    _ftShownKey = key; _ftShownAt = now; _ftActive = true; _ftTblLogged = _ftPkLogged = false; _ftShownDay = LiveHub.GameDate;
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
            Color edge = look.ResolveClubEdge(TryGetOurClubColor()), opp = OppClubRing(look);
            _ftCard.style.borderLeftColor = new StyleColor(edge);
            int hs = Whole(d.hs), @as = Whole(d.@as);
            Color win = look.Light ? new Color(0.11f, 0.48f, 0.27f, 1f) : new Color(0.32f, 0.86f, 0.54f, 1f);
            // ft-pk-v1 + fix611 R-5: a level score decided on penalties shows '승 (승부차기)' / '패 (승부차기)' and 'PK 4-3'
            ResolveFtOutcome(d, hs, @as, out int tone, out string resTxt, out string pkTxt);
            if (!_ftPkLogged && hs == @as) { _ftPkLogged = true; Plugin.L.LogInfo($"In-FM ft (lab): level score, period '{d.period}', score text '{d.mscore}', won h {d.homeWon} a {d.awayWon} → '{resTxt}{pkTxt}'."); }
            Color resCol = tone > 0 ? win : tone < 0 ? look.CancelEdge : look.Dim;
            _ftResBadge.style.backgroundColor = new StyleColor(new Color(resCol.r, resCol.g, resCol.b, 0.22f));
            _ftResBadge.style.color = new StyleColor(resCol);
            SetFtText(_ftResBadge, resTxt);
            SetFtText(_ftScoreLbl, ShortClub(d.home) + "  " + ScoreText(hs) + " - " + ScoreText(@as) + "  " + ShortClub(d.away));
            SetFtText(_ftPkLbl, pkTxt.Trim()); SetFtDisplay(_ftPkLbl, pkTxt.Length > 0);

            string comp = string.IsNullOrWhiteSpace(d.comp) ? "" : d.comp.Trim();
            string att = d.att is int a && a > 0 ? "관중 " + a.ToString("N0", CultureInfo.InvariantCulture) + "명" : "";
            string sub = comp.Length > 0 && att.Length > 0 ? comp + "  ·  " + att : comp + att;
            SetFtDisplay(_ftCompLbl, sub.Length > 0);
            if (sub.Length > 0) SetFtText(_ftCompLbl, sub);

            // goals: both sides (infm-ftsides-v1 builder, rebuilt only when the goal list changes)
            CollectFtSides(d, _ftHomeList, _ftAwayList, _ftHomeReds, _ftAwayReds);
            string sig = $"{d.home}|{d.away}|{d.mineHome}|{hs}|{@as}|{_ftHomeList.Count}|{_ftAwayList.Count}|{_ftHomeReds.Count}|{_ftAwayReds.Count}|{(_ftHomeList.Count > 0 ? _ftHomeList[_ftHomeList.Count - 1].Main : "")}|{(_ftAwayList.Count > 0 ? _ftAwayList[_ftAwayList.Count - 1].Main : "")}";
            if (sig != _ftSidesSig) { _ftSidesSig = sig; RebuildFtSidesDom(_ftSidesHost, look, edge, d.mineHome, d.home, d.away, _ftHomeList, _ftAwayList, _ftHomeReds, _ftAwayReds); }

            // MOM (either side) with face + one stat line
            var ourMen = d.mineHome ? d.hMen : d.aMen;
            PickFtTop3(ourMen, out var m1, out var m2, out var m3);
            string momRaw = !string.IsNullOrWhiteSpace(d.potm) ? d.potm : m1?.name ?? "";
            var momMan = FindMan(d.hMen, momRaw) ?? FindMan(d.aMen, momRaw);
            bool momOurs = momMan == null || FindMan(ourMen, momRaw) != null;
            double? momR = d.potmRating ?? momMan?.rating ?? m1?.rating;
            SetFtDisplay(_ftMomRow, momRaw.Length > 0);
            if (momRaw.Length > 0)
            {
                SetFtText(_ftMomName, FtName(momRaw));
                bool hasMomR = momR is double mr && mr > 0;
                SetFtDisplay(_ftMomVal, hasMomR);
                SetFtText(_ftMomVal, hasMomR ? ((double)momR).ToString("0.0", CultureInfo.InvariantCulture) : "");
                if (_weblookOn) { StyleWebMinPill(_ftMomTag, look, momOurs); byte mt = RatingColorTier((float)(momR ?? 0)); _ftMomVal.style.backgroundColor = new StyleColor(RatingPillBg(mt)); _ftMomVal.style.color = new StyleColor(mt == 0 ? look.Dim : Color.white); Round(_ftMomVal, 3.5f); Pad(_ftMomVal, mt == 0 ? 0f : 7f, 1.5f); }
                string line = FtManLine(momMan, 2);
                SetFtDisplay(_ftMomLine, line.Length > 0); if (line.Length > 0) SetFtText(_ftMomLine, line);
                SetFtText(_ftMomTag, momOurs ? "MOM" : "MOM · 상대");
                BindFtFace(_ftMomFaceBox, _ftMomFace, _ftMomInit, momRaw, momOurs ? edge : opp);
            }

            // 오늘의 3인: our best three after the MOM
            int k = 0;
            foreach (var m in new[] { m1, m2, m3, FtFourth(ourMen, m1, m2, m3) })
            {
                if (k >= FtStarRows) break;
                if (m == null || (momRaw.Length > 0 && SamePerson(m.name, momRaw))) continue;
                SetFtDisplay(_ftStarRows[k], true);
                SetFtText(_ftStarName[k], FtName(m.name));
                string line = FtManLine(m, 2);
                SetFtDisplay(_ftStarLine[k], line.Length > 0); if (line.Length > 0) SetFtText(_ftStarLine[k], line);
                SetFtText(_ftStarVal[k], m.rating is double r ? r.ToString("0.0", CultureInfo.InvariantCulture) : "-");
                if (_weblookOn) { byte st = RatingColorTier((float)(m.rating ?? 0)); _ftStarVal[k].style.backgroundColor = new StyleColor(RatingPillBg(st)); _ftStarVal[k].style.color = new StyleColor(st == 0 ? look.Dim : Color.white); Round(_ftStarVal[k], 3.5f); Pad(_ftStarVal[k], st == 0 ? 0f : 6f, 1f); }
                BindFtFace(_ftStarFaceBox[k], _ftStarFace[k], _ftStarInit[k], m.name, edge);
                k++;
            }
            for (int i = k; i < FtStarRows; i++) SetFtDisplay(_ftStarRows[i], false);
            SetFtDisplay(_ftStarSec, k > 0);

            // ft-cup-v1 (jacob 12-14 PC '겹치는건 나올필요없을꺼같고 차라리 순위표'): FM's own stats screen sits right behind the card,
            // so the left column ends with what FM does not show there: league matches = table (kick-off place → now, 5 rows);
            // cups = the other results FM listed with ours; nothing listed = the league table as it stands.
            int tn = LiveMatch.CopyFtTable(d, _ftTblBuf, out int kickPos, out int nowPos), on2 = 0;
            bool cupTable = false;
            if (tn == 0)
            {
                on2 = LiveMatch.CopyFtOthers(d, _ftOthBuf);
                if (on2 == 0) { tn = LiveMatch.CopyFtTable(d, _ftTblBuf, out kickPos, out nowPos, anyComp: true); cupTable = tn > 0; }
            }
            SetFtDisplay(_ftTblSec, tn > 0); SetFtDisplay(_ftOthSec, on2 > 0);
            if (!_ftTblLogged) { _ftTblLogged = true; Plugin.L.LogInfo($"In-FM ft (lab): table rows {tn}{(cupTable ? " (league, cup match)" : "")}, kick-off {kickPos}, now {nowPos}, other results {on2}, comp '{comp}', {LiveMatch.FtScoresDiag}.");
                try { Plugin.L.LogInfo("In-FM ft (lab): [inc-diag] h: " + IncDiag(d.hInc) + " | a: " + IncDiag(d.aInc) + " | scorers '" + (d.scorers ?? "") + "'."); } catch (Exception) { } }
            if (tn > 0)
            {
                int diff = cupTable || kickPos <= 0 ? 0 : kickPos - nowPos;
                string tl = cupTable ? "리그 " + nowPos + "위 (이번 경기는 컵)" : kickPos <= 0 ? "지금 " + nowPos + "위" : diff == 0 ? kickPos + "위 그대로" : "킥오프 " + kickPos + "위  →  지금 " + nowPos + "위  " + (diff > 0 ? "▲" : "▼") + Math.Abs(diff);
                SetFtText(_ftTblLine, tl);
                _ftTblLine.style.color = new StyleColor(diff > 0 ? win : diff < 0 ? look.CancelEdge : look.Text);
                for (int i = 0; i < FtTblRows; i++)
                {
                    bool on = i < tn; SetFtDisplay(_ftTblRowEls[i], on);
                    if (!on) continue;
                    var r = _ftTblBuf[i];
                    Color c = r.Mine ? look.Accent : look.Text;
                    SetFtText(_ftTblPos[i], r.Pos.ToString(CultureInfo.InvariantCulture));
                    SetFtText(_ftTblTeam[i], ShortClub(r.Team));
                    SetFtText(_ftTblPl[i], r.Played.ToString(CultureInfo.InvariantCulture));
                    SetFtText(_ftTblGd[i], (r.Gd > 0 ? "+" : "") + r.Gd.ToString(CultureInfo.InvariantCulture));
                    SetFtText(_ftTblPts[i], r.Points.ToString(CultureInfo.InvariantCulture));
                    _ftTblTeam[i].style.color = _ftTblPts[i].style.color = new StyleColor(c);
                    _ftTblRowEls[i].style.backgroundColor = new StyleColor(r.Mine ? (_weblookOn ? look.CloseBg : new Color(edge.r, edge.g, edge.b, 0.16f)) : new Color(0f, 0f, 0f, 0f));
                    if (_weblookOn) { _ftTblRowEls[i].style.borderLeftWidth = new StyleFloat(r.Mine ? 3f : 0f); _ftTblRowEls[i].style.borderLeftColor = new StyleColor(look.Accent); }
                    Try(() => _ftTblTeam[i].style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(r.Mine ? FontStyle.Bold : FontStyle.Normal));
                }
            }
            for (int i = 0; i < FtOthRows; i++)
            {
                bool on = i < on2; SetFtDisplay(_ftOthRows[i], on);
                if (!on) continue;
                var o = _ftOthBuf[i];
                SetFtText(_ftOthHome[i], ShortClub(o.Home)); SetFtText(_ftOthScore[i], o.Hs + " - " + o.As); SetFtText(_ftOthAway[i], ShortClub(o.Away));
                _ftOthScore[i].style.color = new StyleColor(o.Done ? look.Text : look.Dim);
            }
        }

        /// <summary>ft-cup-v1 (PC 12-14 'Demarai Gr...'): a long name as 'D. Gray' so the MOM / 3인 rows never cut it.</summary>
        // ft-name-v2 (PC 12cfd933: '28′ Christoph…' cut): first-name initial always, 'C. Klarer' (one-word names as they are).
        // og-diag-v1 (PC b31ea963: an own goal was in neither FT column): every incident type@time/player once per FT, so the PC log
        // shows the number FM uses for an own goal.
        private static string IncDiag(System.Collections.Generic.List<LiveMatch.Inc> list)
        {
            if (list == null) return "-";
            var sb = new System.Text.StringBuilder();
            for (int i = 0; i < list.Count && i < 40; i++) { var x = list[i]; if (x == null) continue; sb.Append(x.type).Append('@').Append(x.time).Append('/').Append(x.p).Append(' '); }
            return sb.ToString();
        }

        private static string InitName(string name)
        {
            string n = (name ?? "").Trim();
            int sp = n.IndexOf(' ');
            return sp > 0 && n.Length > 8 ? n.Substring(0, 1) + ". " + ShortPerson(n.Substring(sp + 1)) : ShortPerson(n);
        }

        private static string FtName(string name)
        {
            string n = (name ?? "").Trim();
            if (n.Length <= 11) return n;
            int sp = n.IndexOf(' ');
            if (sp > 0 && sp < n.Length - 1) { string s = n.Substring(0, 1) + ". " + n.Substring(sp + 1).Trim(); return s.Length <= 15 ? s : ShortPerson(n.Substring(n.LastIndexOf(' ') + 1)); }
            return ShortPerson(n);
        }

        /// <summary>ft-plus-v1: a short line of what the player did, most telling first (goals, assists, saves, key passes, ...).</summary>
        private static string FtManLine(LiveMatch.Man m, int max)
        {
            if (m == null) return "";
            var parts = new List<string>(4);
            void Add(int? v, string label, bool suffix) { if (parts.Count < max && v is int n && n > 0) parts.Add(suffix ? n + label : label + " " + n); }
            if (m.goals is int g && g > 0 && parts.Count < max) parts.Add(g + "골");
            Add(m.assists, "도움", true);
            Add(m.saves, "선방", false);
            Add(m.keyPasses, "키패스", false);
            if (parts.Count < max && m.shots is int sh && sh >= 3) parts.Add("슈팅 " + sh);   // ft-mom-fit-v1 (PC 2bac4658: '슈팅 6(유효…' was cut)
            int def = (m.tackles ?? 0) + (m.interceptions ?? 0);
            if (parts.Count < max && def >= 3) parts.Add("태클·차단 " + def);
            Add(m.dribbles, "드리블", false);
            if (parts.Count < max && m.passes is int p && p >= 20 && m.passesOk is int ok) parts.Add("패스 " + Math.Round(100.0 * ok / p) + "%");
            return string.Join(" · ", parts);
        }

        private static LiveMatch.Man FindMan(List<LiveMatch.Man> men, string name)
        {
            if (men == null || string.IsNullOrWhiteSpace(name)) return null;
            for (int i = 0; i < men.Count; i++) if (men[i] != null && SamePerson(men[i].name, name)) return men[i];
            return null;
        }

        private static bool SamePerson(string a, string b)
        {
            if (string.IsNullOrWhiteSpace(a) || string.IsNullOrWhiteSpace(b)) return false;
            return string.Equals(a.Trim(), b.Trim(), StringComparison.OrdinalIgnoreCase) || string.Equals(ShortPerson(a), ShortPerson(b), StringComparison.OrdinalIgnoreCase);
        }

        private static LiveMatch.Man FtFourth(List<LiveMatch.Man> men, LiveMatch.Man m1, LiveMatch.Man m2, LiveMatch.Man m3)
        {
            if (men == null) return null;
            LiveMatch.Man best = null; double br = -1;
            for (int i = 0; i < men.Count; i++)
            {
                var m = men[i];
                if (m == null || m == m1 || m == m2 || m == m3 || !(m.rating is double r) || r <= br) continue;
                best = m; br = r;
            }
            return best;
        }

        private static Color OppClubRing(InFmLook look) =>
            look.Light ? Color.Lerp(look.OpponentEdge, new Color(0.18f, 0.38f, 0.68f, 1f), 0.48f) : Color.Lerp(look.OpponentEdge, new Color(0.40f, 0.60f, 0.88f, 1f), 0.45f);

        private static string AvatarInitials(string name)
        {
            string s = NoEmoji(ShortPerson(name ?? "")).Trim();
            if (s.Length == 0) return "?";
            char c0 = char.ToUpperInvariant(s[0]);
            if (c0 > 0x2E7F) return c0.ToString();
            int sp = s.LastIndexOf(' ');
            if (sp > 0 && sp < s.Length - 1) { char c1 = char.ToUpperInvariant(s[sp + 1]); if (c1 <= 0x2E7F && char.IsLetter(c1)) return new string(new[] { c0, c1 }); }
            return c0.ToString();
        }

        /// <summary>infm-polish4-v1: circular avatar with club-colour ring and crisp 1-2 letter web initials when no photo is loaded.</summary>
        private void BindFtFace(VisualElement box, VisualElement face, Label init, string name, Color edge)
        {
            var look = _igLook; Texture2D tex = null;
            if (!string.IsNullOrWhiteSpace(name) && !_scorerFaces.TryGetValue(name.Trim(), out tex)) _scorerFaces.TryGetValue(ShortPerson(name), out tex);
            Color ring = new Color(edge.r, edge.g, edge.b, tex != null ? 0.84f : 0.96f);
            Color fill = tex != null ? look.CloseBg : Color.Lerp(look.CloseBg, new Color(edge.r, edge.g, edge.b, 1f), look.Light ? 0.14f : 0.22f);
            fill.a = 0.96f;
            box.style.borderTopColor = box.style.borderRightColor = box.style.borderBottomColor = box.style.borderLeftColor = new StyleColor(ring);
            box.style.backgroundColor = new StyleColor(fill);
            if (tex != null) SetPicture(face, tex);
            SetFtDisplay(face, tex != null); SetFtDisplay(init, tex == null);
            if (tex == null && init != null)
            {
                init.style.color = new StyleColor(EnsureContrast(Color.Lerp(look.Text, new Color(edge.r, edge.g, edge.b, 1f), 0.25f), fill, 4.5f, look.Light));
                string ini = AvatarInitials(name); if (init.text != ini) init.text = ini;
            }
        }

        internal static void ResolveFtOutcome(LiveMatch.Detail d, int hs, int @as, out int tone, out string badge, out string pkSuffix) {
            int us = d.mineHome ? hs : @as, them = d.mineHome ? @as : hs; pkSuffix = "";
            if (us != them) { tone = us > them ? 1 : -1; badge = tone > 0 ? "승" : "패"; return; }
            int ph = -1, pa = -1;
            if (!TryParseBracketPk(d.mscore, out ph, out pa)) TryParseBracketPk(d.period, out ph, out pa);
            if (ph < 0 || ph == pa) {
                int h7 = CountIncType(d.hInc, "7"), a7 = CountIncType(d.aInc, "7"), h8 = CountIncType(d.hInc, "8"), a8 = CountIncType(d.aInc, "8");
                if (h7 + a7 + h8 + a8 > 0) {
                    bool pick8 = d.homeWon ? (h8 > a8 && h7 <= a7) : d.awayWon ? (a8 > h8 && a7 <= h7) : (h7 == a7 || (h8 != a8 && h8 + a8 > h7 + a7));
                    ph = pick8 ? h8 : h7; pa = pick8 ? a8 : a7;
                }
            }
            bool hasPkScore = ph >= 0 && pa >= 0 && ph != pa;
            int pkWin = hasPkScore ? ((d.mineHome ? ph > pa : pa > ph) ? 1 : -1) : (d.homeWon != d.awayWon ? ((d.mineHome ? d.homeWon : d.awayWon) ? 1 : -1) : 0);
            if (pkWin != 0) { tone = pkWin; badge = pkWin > 0 ? "승 (승부차기)" : "패 (승부차기)"; if (hasPkScore) pkSuffix = " (PK " + ScoreText(ph) + "-" + ScoreText(pa) + ")"; return; }
            tone = 0; badge = "무";
        }
        private static int CountIncType(List<LiveMatch.Inc> list, string t) { int n = 0; if (list != null) for (int i = 0; i < list.Count; i++) if (list[i]?.type?.Trim() == t) n++; return n; }
        private static bool TryParseBracketPk(string s, out int h, out int a) {
            h = a = -1; if (string.IsNullOrEmpty(s)) return false;
            int lp = s.IndexOf('('), rp = lp >= 0 ? s.IndexOf(')', lp + 1) : -1; if (rp < 0) return false;
            string sub = s.Substring(lp + 1, rp - lp - 1); int sep = sub.IndexOfAny(new[] { '-', ':' }); if (sep <= 0) return false;
            return int.TryParse(sub.Substring(0, sep).Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out h) && int.TryParse(sub.Substring(sep + 1).Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out a);
        }



        internal static void CollectFtSides(LiveMatch.Detail d, List<FtGoalRow> hGoals, List<FtGoalRow> aGoals, List<string> hReds, List<string> aReds)
        {
            hGoals.Clear(); aGoals.Clear(); hReds.Clear(); aReds.Clear();
            if (d == null) return;
            for (int side = 0; side < 2; side++)
            {
                bool srcHome = side == 0;
                var list = srcHome ? d.hInc : d.aInc;
                var ownMen = srcHome ? d.hMen : d.aMen; var ownBench = srcHome ? d.hBench : d.aBench;
                var oppMen = srcHome ? d.aMen : d.hMen; var oppBench = srcHome ? d.aBench : d.hBench;
                var redDst = srcHome ? hReds : aReds;
                if (list != null)
                {
                    for (int i = 0; i < list.Count; i++)
                    {
                        var inc = list[i]; if (inc == null || string.IsNullOrWhiteSpace(inc.p)) continue;
                        int kind = LiveMatch.GoalIncidentKind(inc.type);
                        if (kind == 1 || kind == 2)
                        {
                            bool forHome = kind == 1 ? srcHome : (LiveMatch.SideHasPlayer(oppMen, oppBench, inc.p) ? srcHome : !LiveMatch.SideHasPlayer(ownMen, ownBench, inc.p) && !srcHome);
                            if (kind == 2 && LiveMatch.SideHasPlayer(d.hMen, d.hBench, inc.p)) forHome = false;
                            else if (kind == 2 && LiveMatch.SideHasPlayer(d.aMen, d.aBench, inc.p)) forHome = true;
                            bool pen = kind == 1 && (LiveMatch.IsPenaltyGoalText(inc.type) || ScorerMarkedPen(d.scorers, inc.p, inc.time));
                            string min = FormatMinute(inc.time), who = InitName(inc.p) + (kind == 2 ? " (자책)" : pen ? " (P)" : "");
                            string main = min.Length > 0 ? min + " " + who : who;
                            string ast = kind == 1 && !pen && !string.IsNullOrWhiteSpace(inc.p2) && !string.Equals(inc.p2.Trim(), inc.p.Trim(), StringComparison.OrdinalIgnoreCase) ? "도움 " + InitName(inc.p2) : "";
                            (forHome ? hGoals : aGoals).Add(new FtGoalRow(main, ast));
                        }
                        else if (LiveMatch.IsRedIncidentForSide(inc, ownMen))
                        {
                            string min = FormatMinute(inc.time), line = (min.Length > 0 ? min + " " : "") + ShortPerson(inc.p);
                            if (!redDst.Contains(line)) redDst.Add(line);
                        }
                    }
                }
                if (redDst.Count == 0 && ownMen != null)
                    for (int i = 0; i < ownMen.Count && redDst.Count < 3; i++)
                        if (ownMen[i]?.red == true && !string.IsNullOrWhiteSpace(ownMen[i].name)) redDst.Add(ShortPerson(ownMen[i].name));
            }
        }

        private static bool ScorerMarkedPen(string scorers, string player, string time)
        {
            if (string.IsNullOrWhiteSpace(scorers) || !LiveMatch.IsPenaltyGoalText(scorers)) return false;
            string p = ShortPerson(player), m = FirstMinuteNumber(time) is int mn && mn > 0 ? mn.ToString(CultureInfo.InvariantCulture) : "";
            foreach (var tok in scorers.Split(ScorerSeparators, StringSplitOptions.RemoveEmptyEntries))
                if (LiveMatch.IsPenaltyGoalText(tok) && ((p.Length > 0 && tok.IndexOf(p, StringComparison.OrdinalIgnoreCase) >= 0) || (m.Length > 0 && System.Text.RegularExpressions.Regex.IsMatch(tok, "(?<!\\d)" + m + "(?!\\d)")))) return true;
            return false;
        }

        private void RebuildFtSidesDom(VisualElement host, InFmLook look, Color edge, bool mineHome, string homeClub, string awayClub,
            List<FtGoalRow> hGoals, List<FtGoalRow> aGoals, List<string> hReds, List<string> aReds)
        {
            host.Clear();
            var cols = MakeFtRow(); cols.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
            cols.Add(BuildFtSideCol(look, mineHome ? edge : OppClubRing(look), ShortClub(homeClub), mineHome, hGoals, hReds, 10f));
            cols.Add(BuildFtSideCol(look, mineHome ? OppClubRing(look) : edge, ShortClub(awayClub), !mineHome, aGoals, aReds, 0f));
            host.Add(cols);
        }

        private VisualElement BuildFtSideCol(InFmLook look, Color barCol, string club, bool ours, List<FtGoalRow> goals, List<string> reds, float mr)
        {
            float minFs = 12f / PpPanelScale();
            var col = MakeFtCol();
            col.style.flexGrow = col.style.flexShrink = new StyleFloat(1f); col.style.flexBasis = new StyleLength(0f); col.style.minWidth = new StyleLength(0f);
            if (mr > 0f) col.style.marginRight = new StyleLength(mr);
            var hdr = MakeFtRow(); hdr.style.marginBottom = new StyleLength(4f);
            var mark = new VisualElement { pickingMode = PickingMode.Ignore };
            mark.style.width = new StyleLength(3f); mark.style.height = new StyleLength(13f); mark.style.marginRight = new StyleLength(6f); mark.style.flexShrink = new StyleFloat(0f);
            mark.style.backgroundColor = new StyleColor(barCol); Round(mark, 1.5f);
            Color mainCol = ours ? look.Text : Color.Lerp(look.Text, look.Dim, 0.36f);
            hdr.Add(mark); hdr.Add(GoalLabel(club, Mathf.Max(15f, minFs), ours ? look.Text : look.Dim, bold: ours)); col.Add(hdr);

            if (goals.Count == 0) col.Add(GoalLabel("—", Mathf.Max(15f, minFs), look.Dim, bold: false));
            else
            {
                int show = goals.Count > 6 ? 5 : goals.Count;
                for (int i = 0; i < show; i++)
                {
                    var g = GoalLabel(goals[i].Main, Mathf.Max(14.5f, minFs), mainCol, bold: ours); AllowWrap(g);
                    if (i > 0) g.style.marginTop = new StyleLength(3f);
                    col.Add(g);
                    if (!string.IsNullOrEmpty(goals[i].Assist))
                    {
                        var a = GoalLabel(goals[i].Assist, Mathf.Max(13.5f, minFs), look.Dim, bold: false); AllowWrap(a);
                        a.style.marginLeft = new StyleLength(8f); col.Add(a);
                    }
                }
                if (goals.Count > 6)
                {
                    var more = GoalLabel("+" + ScoreText(goals.Count - 5) + "골", Mathf.Max(14.5f, minFs), look.Accent, bold: true);
                    more.style.marginTop = new StyleLength(3f); col.Add(more);
                }
            }
            for (int i = 0; i < reds.Count; i++)
            {
                var rRow = MakeFtRow(); rRow.style.marginTop = new StyleLength(i == 0 ? 5f : 2f);
                var rc = new VisualElement { pickingMode = PickingMode.Ignore };
                rc.style.width = new StyleLength(8f); rc.style.height = new StyleLength(11f); rc.style.marginRight = new StyleLength(5f); rc.style.flexShrink = new StyleFloat(0f);
                rc.style.backgroundColor = new StyleColor(look.CancelEdge); Round(rc, 1.5f);
                var rl = GoalLabel(reds[i], Mathf.Max(13.5f, minFs), look.CancelEdge, bold: false); AllowWrap(rl);
                rRow.Add(rc); rRow.Add(rl); col.Add(rRow);
            }
            return col;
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

        private void BuildInFmFt()
        {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFmFt", 2.4f, out var own);
            _ftObject = host; _ftSettings = own; root.pickingMode = PickingMode.Ignore;
            var look = _igLook;
            float minFs = 12f / PpPanelScale(), numFs = Mathf.Max(15f, minFs);
            _ftCache.Clear();

            _ftHolder = MakeFtCol();
            _ftHolder.style.position = new StyleEnum<Position>(Position.Absolute);
            _ftHolder.style.left = _ftHolder.style.right = new StyleLength(0f);
            _ftHolder.style.top = new StyleLength(FtTopY);
            _ftHolder.style.alignItems = new StyleEnum<Align>(Align.Center);

            _ftCard = MakeFtCol();
            _ftCard.style.width = new StyleLength(FtCardW);
            _ftCard.style.backgroundColor = new StyleColor(new Color(look.Bg.r, look.Bg.g, look.Bg.b, 1f));   // ft-solid-v1 (PC 12cfd933: FM text showed through)
            _ftCard.style.borderTopWidth = _ftCard.style.borderRightWidth = _ftCard.style.borderBottomWidth = new StyleFloat(1f);
            _ftCard.style.borderTopColor = _ftCard.style.borderRightColor = _ftCard.style.borderBottomColor = new StyleColor(look.Border);
            _ftCard.style.borderLeftWidth = new StyleFloat(_weblookOn ? 4f : 5f);
            _ftCard.style.borderLeftColor = new StyleColor(look.ResolveClubEdge(TryGetOurClubColor()));
            if (_clip) _ftCard.style.overflow = _hidden;
            Round(_ftCard, _weblookOn ? 3f : 8f); Pad(_ftCard, _weblookOn ? 14f : 16f, _weblookOn ? 11f : 13f);

            // head: 승/무/패 pill · score · ×
            var head = MakeFtRow(); var headLeft = MakeFtRow();
            headLeft.style.flexGrow = headLeft.style.flexShrink = new StyleFloat(1f); headLeft.style.minWidth = new StyleLength(0f);
            if (_weblookOn) { var kLbl = GoalLabel("경기 결과", Mathf.Max(14f, minFs), look.Dim, bold: true); kLbl.style.marginRight = new StyleLength(8f); kLbl.style.flexShrink = new StyleFloat(0f); headLeft.Add(kLbl); }
            _ftResBadge = GoalLabel("", Mathf.Max(_weblookOn ? 14.5f : 17f, minFs), look.Accent, bold: true);
            Round(_ftResBadge, _weblookOn ? 3f : 5f); Pad(_ftResBadge, _weblookOn ? 7f : 9f, 2f); _ftResBadge.style.marginRight = new StyleLength(9f); _ftResBadge.style.flexShrink = new StyleFloat(0f);
            headLeft.Add(_ftResBadge);
            headLeft.Add(_ftScoreLbl = GoalLabel("", Mathf.Max(_weblookOn ? 20f : 23f, minFs + 2f), look.Text, bold: true));
            _ftPkLbl = GoalLabel("", Mathf.Max(14.5f, minFs), look.Accent, bold: true); _ftPkLbl.style.marginLeft = new StyleLength(8f); _ftPkLbl.style.display = DisplayStyle.None; _ftPkLbl.style.flexShrink = new StyleFloat(0f);
            if (_weblookOn) StyleWebMinPill(_ftPkLbl, look, true);
            headLeft.Add(_ftPkLbl);
            head.Add(headLeft);
            _ftBody = MakeFtCol();
            if (!_moveBroken) { _mvFt.HasSavedCustomPos(); _mvFt.Folded = false; }   // ft-open-v1 (PC b31ea963): every FT card opens full; the place is still kept
            if (!_moveBroken) _mvFt.AttachHeader(   // ft-move-v1 (jacob 12-14 "경기후 팝업도 옮기거나 작게하거나 끌수있게"): always, like the board
                this, head, _ftHolder, _ftCard, look, false, (1920f - FtCardW) / 2f, FtTopY, FtCardW, f => SetFtDisplay(_ftBody, !f));
            else Try(() => head.Add(_ftClose = BuildFtCloseButton(look)));
            _ftCard.Add(head);
            _ftCompLbl = GoalLabel("", Mathf.Max(14f, minFs), look.Dim, bold: false); _ftCompLbl.style.marginTop = new StyleLength(4f); AllowWrap(_ftCompLbl);
            _ftBody.Add(_ftCompLbl);
            _ftBody.Add(MakeFtSep(look));

            var body = MakeFtRow(); body.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
            var left = MakeFtCol(); left.style.width = new StyleLength(FtLeftW); left.style.flexShrink = new StyleFloat(0f);
            var right = MakeFtCol(); right.style.flexGrow = right.style.flexShrink = new StyleFloat(1f); right.style.minWidth = new StyleLength(0f);
            right.style.marginLeft = new StyleLength(FtGap); right.style.paddingLeft = new StyleLength(FtGap);
            right.style.borderLeftWidth = new StyleFloat(1f); right.style.borderLeftColor = new StyleColor(look.Divider);
            body.Add(left); body.Add(right); _ftBody.Add(body); _ftCard.Add(_ftBody);

            // left 1: goals, two sides under club names
            _ftGoalSec = MakeFtCol();
            _ftGoalSec.Add(FtSecTitle(look, "득점", minFs));
            _ftSidesHost = MakeFtCol(); _ftSidesSig = null;
            _ftGoalSec.Add(_ftSidesHost);
            left.Add(_ftGoalSec);

            // left 2: 리그 순위 (league) / 다른 경기 결과 (cup)  (ft-cup-v1)
            float posW = Mathf.Max(24f, Mathf.Ceil(minFs * 1.35f)), plW = Mathf.Max(32f, Mathf.Ceil(minFs * 2.05f));
            float gdW = Mathf.Max(38f, Mathf.Ceil(minFs * 2.25f)), ptsW = Mathf.Max(36f, Mathf.Ceil(minFs * 2.10f));
            _ftTblSec = MakeFtCol(); _ftTblSec.style.marginTop = new StyleLength(12f);
            _ftTblSec.Add(FtSecTitle(look, "리그 순위", minFs));
            _ftTblLine = GoalLabel("", Mathf.Max(14.5f, minFs), look.Text, bold: true); _ftTblLine.style.marginBottom = new StyleLength(4f); AllowWrap(_ftTblLine);
            _ftTblSec.Add(_ftTblLine);
            var th = MakeFtRow(); Pad(th, 4f, 0f); if (_weblookOn) StyleWebColBand(th, look);
            var hp = FtCell(look, posW, false, numFs); hp.text = "순"; var ht = FtCell(look, -1f, false, numFs); ht.text = "팀"; var hpl = FtCell(look, plW, true, numFs); hpl.text = "경기";
            var hgd = FtCell(look, gdW, true, numFs); hgd.text = "득실"; var hpt = FtCell(look, ptsW, true, numFs); hpt.text = "승점";
            float thFs = Mathf.Max(13.5f, minFs);
            foreach (var hl in new[] { hp, ht, hpl, hgd, hpt }) { hl.style.color = new StyleColor(look.Dim); hl.style.fontSize = new StyleLength(thFs); th.Add(hl); }
            _ftTblSec.Add(th);
            for (int i = 0; i < FtTblRows; i++)
            {
                var r = MakeFtRow(); Round(r, _weblookOn ? 2f : 4f); Pad(r, 4f, 2f); r.style.marginTop = new StyleLength(1f); if (_weblookOn) StyleWebHairlineRow(r, look);
                _ftTblPos[i] = FtCell(look, posW, false, numFs); _ftTblTeam[i] = FtCell(look, -1f, false, numFs); AllowWrap(_ftTblTeam[i]);
                _ftTblPl[i] = FtCell(look, plW, true, numFs); _ftTblGd[i] = FtCell(look, gdW, true, numFs); _ftTblPts[i] = FtCell(look, ptsW, true, numFs);
                _ftTblPos[i].style.color = _ftTblPl[i].style.color = _ftTblGd[i].style.color = new StyleColor(look.Dim);
                Try(() => _ftTblPts[i].style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold));
                r.Add(_ftTblPos[i]); r.Add(_ftTblTeam[i]); r.Add(_ftTblPl[i]); r.Add(_ftTblGd[i]); r.Add(_ftTblPts[i]);
                _ftTblSec.Add(_ftTblRowEls[i] = r);
            }
            left.Add(_ftTblSec);

            float othScoreW = Mathf.Max(58f, Mathf.Ceil(minFs * 3.5f));
            _ftOthSec = MakeFtCol(); _ftOthSec.style.marginTop = new StyleLength(12f);
            _ftOthSec.Add(FtSecTitle(look, "다른 경기 결과", minFs));
            for (int i = 0; i < FtOthRows; i++)
            {
                var r = MakeFtRow(); r.style.marginTop = new StyleLength(i == 0 ? 0f : 3f); if (_weblookOn) { Pad(r, 0f, 1.5f); StyleWebHairlineRow(r, look); }
                _ftOthHome[i] = FtCell(look, -1f, true, numFs); _ftOthScore[i] = FtCell(look, othScoreW, false, numFs); _ftOthAway[i] = FtCell(look, -1f, false, numFs);
                Try(() => _ftOthScore[i].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                Try(() => _ftOthScore[i].style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold));
                r.Add(_ftOthHome[i]); r.Add(_ftOthScore[i]); r.Add(_ftOthAway[i]);
                _ftOthSec.Add(_ftOthRows[i] = r);
            }
            left.Add(_ftOthSec);

            // right 1: MOM hero block (tag + rating pill on top row, full-width name & stat line underneath)
            _ftMomRow = MakeFtCol();
            if (_weblookOn) { _ftMomRow.style.backgroundColor = new StyleColor(look.CloseBg); _ftMomRow.style.borderTopWidth = _ftMomRow.style.borderRightWidth = _ftMomRow.style.borderBottomWidth = new StyleFloat(1f); _ftMomRow.style.borderTopColor = _ftMomRow.style.borderRightColor = _ftMomRow.style.borderBottomColor = new StyleColor(look.Border); _ftMomRow.style.borderLeftWidth = new StyleFloat(3f); _ftMomRow.style.borderLeftColor = new StyleColor(look.Accent); Round(_ftMomRow, 4f); Pad(_ftMomRow, 10f, 8f); }
            var momLine = MakeFtRow();
            BuildFtFace(look, 46f, out _ftMomFaceBox, out _ftMomFace, out _ftMomInit);
            momLine.Add(_ftMomFaceBox);
            var momText = MakeFtCol(); momText.style.flexGrow = momText.style.flexShrink = new StyleFloat(1f); momText.style.minWidth = new StyleLength(0f); momText.style.marginLeft = new StyleLength(10f);
            var momTop = MakeFtRow();
            _ftMomTag = GoalLabel("MOM", Mathf.Max(13.5f, minFs), look.Accent, bold: true); if (_weblookOn) StyleWebMinPill(_ftMomTag, look, true);
            var momSp = new VisualElement { pickingMode = PickingMode.Ignore }; momSp.style.flexGrow = new StyleFloat(1f);
            _ftMomVal = GoalLabel("", Mathf.Max(_weblookOn ? 16.5f : 21f, minFs + 1f), look.Accent, bold: true); _ftMomVal.style.marginLeft = new StyleLength(6f); _ftMomVal.style.flexShrink = new StyleFloat(0f);
            momTop.Add(_ftMomTag); momTop.Add(momSp); momTop.Add(_ftMomVal);
            _ftMomName = GoalLabel("", Mathf.Max(17.5f, minFs + 1f), look.Text, bold: true); _ftMomName.style.marginTop = new StyleLength(2f); AllowWrap(_ftMomName);
            _ftMomLine = GoalLabel("", Mathf.Max(14f, minFs), look.Dim, bold: false); _ftMomLine.style.marginTop = new StyleLength(1f); AllowWrap(_ftMomLine);
            momText.Add(momTop); momText.Add(_ftMomName); momText.Add(_ftMomLine);
            momLine.Add(momText); _ftMomRow.Add(momLine); right.Add(_ftMomRow);

            // right 2: 오늘의 3인 (name + rating pill on top row, full-width stat line below)
            _ftStarSec = MakeFtCol(); _ftStarSec.style.marginTop = new StyleLength(12f);
            _ftStarSec.Add(FtSecTitle(look, "오늘의 3인", minFs));
            for (int i = 0; i < FtStarRows; i++)
            {
                var r = MakeFtRow(); r.style.marginTop = new StyleLength(i == 0 ? 2f : 5f); if (_weblookOn) { Pad(r, 0f, 3f); StyleWebHairlineRow(r, look); }
                BuildFtFace(look, 36f, out _ftStarFaceBox[i], out _ftStarFace[i], out _ftStarInit[i]);
                r.Add(_ftStarFaceBox[i]);
                var t = MakeFtCol(); t.style.flexGrow = t.style.flexShrink = new StyleFloat(1f); t.style.minWidth = new StyleLength(0f); t.style.marginLeft = new StyleLength(9f);
                var stTop = MakeFtRow();
                _ftStarName[i] = GoalLabel("", Mathf.Max(15f, minFs), look.Text, bold: true); _ftStarName[i].style.flexGrow = _ftStarName[i].style.flexShrink = new StyleFloat(1f); _ftStarName[i].style.minWidth = new StyleLength(0f); AllowWrap(_ftStarName[i]);
                _ftStarVal[i] = GoalLabel("", Mathf.Max(15.5f, minFs), look.Text, bold: true); _ftStarVal[i].style.marginLeft = new StyleLength(6f); _ftStarVal[i].style.flexShrink = new StyleFloat(0f);
                stTop.Add(_ftStarName[i]); stTop.Add(_ftStarVal[i]);
                _ftStarLine[i] = GoalLabel("", Mathf.Max(13.5f, minFs), look.Dim, bold: false); _ftStarLine[i].style.marginTop = new StyleLength(1f); AllowWrap(_ftStarLine[i]);
                t.Add(stTop); t.Add(_ftStarLine[i]); r.Add(t);
                _ftStarSec.Add(_ftStarRows[i] = r);
            }
            right.Add(_ftStarSec);

            _ftHolder.Add(_ftCard); root.Add(_ftHolder);
            _ftCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM ft (lab): built inside FM in {_ftCreateMs:0.0} ms, {how} (ft-plus-v1, {FtCardW:0} px).");
        }

        private Label FtSecTitle(InFmLook look, string text, float minFs)
        {
            var l = GoalLabel(text, Mathf.Max(14.5f, minFs), look.Dim, bold: true); l.style.marginBottom = new StyleLength(4f);
            Try(() => l.style.letterSpacing = new StyleLength(0.5f));
            return l;
        }

        private Label FtCell(InFmLook look, float width, bool rightAlign, float fs)
        {
            var l = GoalLabel("", fs, look.Text, bold: false);
            if (width > 0) { l.style.width = new StyleLength(width); l.style.flexShrink = new StyleFloat(0f); }
            else { l.style.flexGrow = l.style.flexShrink = new StyleFloat(1f); l.style.minWidth = new StyleLength(0f); }
            if (rightAlign) Try(() => l.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
            return l;
        }

        private void BuildFtFace(InFmLook look, float size, out VisualElement box, out VisualElement face, out Label init)
        {
            float minFs = 12f / PpPanelScale();
            var b = new VisualElement { pickingMode = PickingMode.Ignore };
            b.style.width = b.style.height = new StyleLength(size); b.style.flexShrink = new StyleFloat(0f); b.style.backgroundColor = new StyleColor(look.CloseBg);
            b.style.borderTopWidth = b.style.borderRightWidth = b.style.borderBottomWidth = b.style.borderLeftWidth = new StyleFloat(2f);
            b.style.alignItems = new StyleEnum<Align>(Align.Center); Try(() => b.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Round(b, size * 0.5f); if (_clip) b.style.overflow = _hidden;
            VisualElement fc; try { fc = new Image(); } catch (Exception) { fc = new VisualElement(); }
            fc.pickingMode = PickingMode.Ignore; fc.style.width = fc.style.height = new StyleLength(size - 4f); fc.style.display = DisplayStyle.None; Round(fc, (size - 4f) * 0.5f);
            var lbl = GoalLabel("", Mathf.Max(Mathf.Max(13.5f, Mathf.Round(size * 0.36f)), minFs), look.Text, bold: true);
            Try(() => lbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            b.Add(fc); b.Add(lbl); box = b; face = fc; init = lbl;
        }

        private Button BuildFtCloseButton(InFmLook look)
        {
            _ftCloseHandler = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(new Action(() => _ftDismissAsk = true));
            var close = new Button { text = "×", pickingMode = PickingMode.Position };
            close.style.fontSize = new StyleLength(Mathf.Max(18f, 12f / PpPanelScale())); close.style.color = new StyleColor(look.Dim);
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
        private static VisualElement MakeFtCol() { var c = new VisualElement { pickingMode = PickingMode.Ignore }; c.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column); return c; }
        private void AllowWrap(Label l) { if (l != null && _wrap) Try(() => l.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal)); }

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

        private void SetFtText(Label label, string value)
        {
            if (label == null) return;
            value ??= "";
            if (_ftCache.TryGetValue(label, out var had) && had == value) return;
            _ftCache[label] = value; label.text = NoEmoji(value); _ftUpdates++;
        }
        private void DismissInFmFt() { _ftActive = false; _ftHot = _ftLmbWasDown = _ftDismissAsk = false; _mvFt.ClearHot(); SetFtDisplay(_ftCard, false); ReleaseHeldScorerFaces(); }

        private void HideInFmFt(string why)
        {
            bool had = _ftObject != null; _ftActive = false; ReleaseHeldScorerFaces();
            try { if (_ftObject != null) UnityEngine.Object.Destroy(_ftObject); } catch (Exception) { }
            try { if (_ftSettings != null) UnityEngine.Object.Destroy(_ftSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM ft (lab): removed (" + why + ").");
            _mvFt.Detach(); _ftBody = null;
            _ftObject = null; _ftSettings = null;
            _ftHolder = _ftCard = _ftGoalSec = _ftSidesHost = _ftOthSec = _ftMomRow = _ftStarSec = _ftTblSec = _ftMomFaceBox = _ftMomFace = null;
            _ftResBadge = _ftScoreLbl = _ftCompLbl = _ftMomName = _ftMomVal = _ftMomLine = _ftMomTag = _ftMomInit =  _ftTblLine = _ftPkLbl = null;
            _ftSidesSig = null; _ftHomeList.Clear(); _ftAwayList.Clear(); _ftHomeReds.Clear(); _ftAwayReds.Clear();
            Array.Clear(_ftOthRows); Array.Clear(_ftOthHome); Array.Clear(_ftOthScore); Array.Clear(_ftOthAway);
            Array.Clear(_ftStarRows); Array.Clear(_ftStarFace); Array.Clear(_ftStarFaceBox); Array.Clear(_ftStarName); Array.Clear(_ftStarLine); Array.Clear(_ftStarVal); Array.Clear(_ftStarInit);
            Array.Clear(_ftTblRowEls); Array.Clear(_ftTblPos); Array.Clear(_ftTblTeam); Array.Clear(_ftTblPl); Array.Clear(_ftTblGd); Array.Clear(_ftTblPts);
            _ftCache.Clear();
            _ftClose = null; _ftCloseHandler = null; _ftHover.Clear(); _ftHot = _ftLmbWasDown = _ftDismissAsk = false;
        }

        private void LogInFmFtMinute(DateTime now)
        {
            if (_ftLogAt == DateTime.MinValue) { _ftLogAt = now; return; }
            if ((now - _ftLogAt).TotalSeconds < 60) return;
            if (_ftOn && _ftFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM ftsides (lab) last minute: frames {_ftFrames}, shown {_ftShownFrames}, our work avg {_ftTicks * 1e6 / f / _ftFrames:0.0} µs/frame.");
                Plugin.L.LogInfo($"In-FM ft (lab) last minute: frames {_ftFrames}, shown {_ftShownFrames}, text updates {_ftUpdates}, " +
                    $"our work avg {_ftTicks * 1e6 / f / _ftFrames:0.0} µs/frame, worst {_ftTicksMax * 1000.0 / f:0.00} ms, build {(_ftCreateMs < 0 ? "-" : _ftCreateMs.ToString("0.0"))} ms.");
            }
            _ftLogAt = now; _ftTicks = _ftTicksMax = _ftFrames = _ftUpdates = _ftShownFrames = 0;
        }
    }
}