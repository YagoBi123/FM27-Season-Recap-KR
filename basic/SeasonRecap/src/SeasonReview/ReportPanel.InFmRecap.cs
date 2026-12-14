using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using UnityEngine;
using UnityEngine.UIElements;
namespace SeasonReview {
    /// <summary>infm-recap-v1 (LAB, default OFF): keeps the 5 most recent matches' FT card and HT summary in memory and renders a collapsible Muk '최근 경기' section in Ctrl+F6.</summary>
    internal sealed partial class ReportPanel {
        private const int RecapMaxMatches = 5;
        private sealed class RecapHtSnap {
            public string MatchPair, ScoreLine, BestName, BestVal, WarnName, WarnVal, SubsLine;
            public readonly List<(string Label, string Home, string Away, int HomePct, bool HomeLead, bool AwayLead)> Stats = new(4);
        }
        private sealed class RecapMatchEntry {
            public string Key, PairKey, ResText, ScoreLine, OppLine, DateText, Comp, MomName, MomVal, AttLine;
            public int ResTone;
            public bool MineHome;
            public readonly List<string> HomeGoals = new(4), AwayGoals = new(4);
            public readonly List<(string Name, string Val)> Top3 = new(3);
            public RecapHtSnap Ht;
        }
        private readonly List<RecapMatchEntry> _recapMatches = new(RecapMaxMatches + 1);
        private RecapHtSnap _recapPendingHt;
        private string _recapOwnerClub, _recapExpandedKey;
        private bool _recapOn, _recapBroken, _recapFolded, _recapHadCareer, _recapHadHubData;
        private DateTime _recapNextLook = DateTime.MinValue, _recapLogAt = DateTime.MinValue;
        private long _recapTicks, _recapTicksMax, _recapFrames, _recapCaptured;
        private double _recapPanelMs = -1;
        private void TickInFmRecap() {
            if (_recapBroken || !_recapOn) return;
            var now = DateTime.UtcNow;
            long t0 = Stopwatch.GetTimestamp();
            try {
                _recapFrames++;
                if (now < _recapNextLook) return;
                _recapNextLook = now.AddMilliseconds(500);
                bool career = SeasonController.CareerLoaded();
                if (career) _recapHadCareer = true;
                else if (_recapHadCareer) { _recapHadCareer = false; ClearInFmRecapHistory("save unloaded"); }
                if (!LiveHub.NoDataYet) _recapHadHubData = true;
                else if (_recapHadHubData) { _recapHadHubData = false; ClearInFmRecapHistory("hub reset"); }
                if (LiveHub.NoClubJson != null && LiveHub.NoClubJson.StartsWith("{\"noClub\":true", StringComparison.Ordinal))
                    ClearInFmRecapHistory("no club");
                var card = LiveMatch.CardNow;
                if (card.HasValue) {
                    var raw = card.Value;
                    SyncRecapClubOwner(ShortClub(raw.MineHome ? raw.Home : raw.Away));
                    if (IsHalfTimePeriod(raw.Period)) CaptureInFmRecapHt(HoldForSpoiler(now, raw), LiveMatch.MatchNow);
                }
                var ft = LiveMatch.FullTimeNow;
                if (ft == null || ft.replay == "True" || !IsMatchFinished(ft.done, ft.period, ft.time)) return;
                if (_ifDelay > 0 && _ifDelay <= 30 && _igSeenAt != DateTime.MinValue && (now - _igSeenAt).TotalSeconds < _ifDelay) return;
                SyncRecapClubOwner(ShortClub(ft.mineHome ? ft.home : ft.away));
                CaptureInFmRecapFt(ft);
            }
            catch (Exception e) {
                _recapBroken = true;
                try { Plugin.L.LogWarning("In-FM recap (lab) switched off for this session after an error: " + e.Message); } catch (Exception) { }
            }
            finally {
                try { long spent = Stopwatch.GetTimestamp() - t0; _recapTicks += spent; if (spent > _recapTicksMax) _recapTicksMax = spent; LogInFmRecapMinute(now); }
                catch (Exception) { }
            }
        }
        private void SyncRecapClubOwner(string club) {
            if (string.IsNullOrWhiteSpace(club)) return;
            if (_recapOwnerClub != null && !string.Equals(_recapOwnerClub, club, StringComparison.OrdinalIgnoreCase)) ClearInFmRecapHistory("club changed");
            _recapOwnerClub = club;
        }
        private void ClearInFmRecapHistory(string why) {
            bool had = _recapMatches.Count > 0 || _recapPendingHt != null;
            _recapMatches.Clear(); _recapPendingHt = null; _recapOwnerClub = _recapExpandedKey = null;
            if (had) Plugin.L.LogInfo("In-FM recap (lab): cleared match memory (" + why + ").");
        }
        private void CaptureInFmRecapHt((string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c, LiveMatch.Detail d) {
            string pair = (c.Home ?? "") + "|" + (c.Away ?? "");
            var snap = _recapPendingHt != null && _recapPendingHt.MatchPair == pair ? _recapPendingHt : (_recapPendingHt = new RecapHtSnap { MatchPair = pair });
            snap.ScoreLine = ShortClub(c.Home) + " " + ScoreText(Whole(c.Hs)) + " - " + ScoreText(Whole(c.As)) + " " + ShortClub(c.Away);
            snap.Stats.Clear();
            for (int i = 0; i < HtStatDefs.Length; i++) {
                var def = HtStatDefs[i];
                if (!TryGetHtStat(d?.hStats, d?.aStats, def.Key1, def.Key2, out double hv, out double av)) continue;
                int hPct = hv + av <= 0.0001 ? 50 : Mathf.Clamp(Mathf.RoundToInt((float)(hv * 100.0 / (hv + av))), 6, 94);
                snap.Stats.Add((def.Label, FormatHtStat(hv, def.Kind), FormatHtStat(av, def.Kind), hPct, c.MineHome && hv > av, !c.MineHome && av > hv));
            }
            PickHtPlayers(d == null ? null : (c.MineHome ? d.hMen : d.aMen), out var best, out var warn);
            snap.BestName = best != null ? ShortPerson(best.name) : ""; snap.BestVal = best != null ? FormatHtMan(best, false) : "";
            snap.WarnName = warn != null ? ShortPerson(warn.name) : ""; snap.WarnVal = warn != null ? FormatHtMan(warn, true) : "";
            snap.SubsLine = d?.qsSubs == null ? "" : d.qsStops != null ? "남은 교체 " + ScoreText(d.qsSubs.Value) + "명 · 기회 " + ScoreText(d.qsStops.Value) + "회" : "남은 교체 " + ScoreText(d.qsSubs.Value) + "명";
        }
        private void CaptureInFmRecapFt(LiveMatch.Detail d) {
            string key = (d.date ?? "") + "|" + (d.home ?? "") + "|" + (d.away ?? ""), pair = (d.home ?? "") + "|" + (d.away ?? "");
            RecapMatchEntry e;
            if (_recapMatches.Count > 0 && _recapMatches[0].Key == key) e = _recapMatches[0];
            else {
                e = new RecapMatchEntry { Key = key, PairKey = pair }; _recapMatches.Insert(0, e);
                while (_recapMatches.Count > RecapMaxMatches) _recapMatches.RemoveAt(_recapMatches.Count - 1);
                _recapCaptured++;
            }
            if (e.Ht == null && _recapPendingHt != null && _recapPendingHt.MatchPair == pair) e.Ht = _recapPendingHt;
            int hs = Whole(d.hs), @as = Whole(d.@as), us = d.mineHome ? hs : @as, them = d.mineHome ? @as : hs;
            e.MineHome = d.mineHome; e.ResTone = us > them ? 1 : us < them ? -1 : 0; e.ResText = us > them ? "승" : us < them ? "패" : "무";
            e.ScoreLine = ShortClub(d.home) + " " + ScoreText(hs) + " - " + ScoreText(@as) + " " + ShortClub(d.away);
            e.OppLine = (d.mineHome ? "홈 · vs " : "원정 · vs ") + ShortClub(d.mineHome ? d.away : d.home);
            string rawDate = (d.date ?? "").Trim(); e.DateText = rawDate.Length >= 10 ? rawDate.Substring(0, 10) : rawDate;
            e.Comp = (d.comp ?? "").Trim();
            FillRecapGoals(d.hInc, e.HomeGoals); FillRecapGoals(d.aInc, e.AwayGoals);
            PickFtTop3(d.mineHome ? d.hMen : d.aMen, out var m1, out var m2, out var m3);
            e.MomName = !string.IsNullOrWhiteSpace(d.potm) ? ShortPerson(d.potm) : (m1 != null ? ShortPerson(m1.name) : "");
            double? momR = d.potmRating ?? FindManRating(d.hMen, d.aMen, d.potm) ?? m1?.rating;
            e.MomVal = momR is double mr && mr > 0 ? mr.ToString("0.0", CultureInfo.InvariantCulture) : "";
            e.Top3.Clear(); AddRecapTop(e.Top3, 1, m1); AddRecapTop(e.Top3, 2, m2); AddRecapTop(e.Top3, 3, m3);
            e.AttLine = d.att is int att && att > 0 ? "관중 " + att.ToString("N0", CultureInfo.InvariantCulture) + "명" : "";
        }
        private static void FillRecapGoals(List<LiveMatch.Inc> src, List<string> dst) {
            dst.Clear(); if (src == null) return;
            for (int i = 0; i < src.Count && dst.Count < 4; i++) {
                var inc = src[i]; if (inc == null || string.IsNullOrWhiteSpace(inc.p)) continue;
                int kind = LiveMatch.GoalIncidentKind(inc.type); if (kind != 1 && kind != 2) continue;
                string who = kind == 2 ? FormatOwnGoal(inc.p) : ShortPerson(inc.p), min = FormatMinute(inc.time);
                dst.Add(min.Length > 0 ? who + " " + min : who);
            }
        }
        private static void AddRecapTop(List<(string Name, string Val)> dst, int rank, LiveMatch.Man m) {
            if (m != null) dst.Add((rank.ToString(CultureInfo.InvariantCulture) + ". " + ShortPerson(m.name), m.rating is double r ? r.ToString("0.0", CultureInfo.InvariantCulture) : "-"));
        }
        private void AddInFmRecapSection(VisualElement page) {
            if (_recapBroken || page == null) return;
            if (DateTime.UtcNow >= _ifNextSwitch) { _ifNextSwitch = DateTime.UtcNow.AddSeconds(3); try { SyncInFmSwitches(); } catch (Exception) { } }
            if (!_recapOn) return;
            long t0 = Stopwatch.GetTimestamp();
            try {
                if (!string.IsNullOrWhiteSpace(_model?.Club)) SyncRecapClubOwner(ShortClub(_model.Club));
                var look = InFmLook.Muk; var edge = look.ResolveClubEdge(TryGetOurClubColor());
                var sec = MakeRecapCardBox(look, edge, look.Bg, 5f, 8f, 16f, 12f); sec.style.marginTop = new StyleLength(10f);
                var topBand = new VisualElement { pickingMode = PickingMode.Ignore };
                topBand.style.height = new StyleLength(2f); topBand.style.marginBottom = new StyleLength(8f);
                topBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.38f)); sec.Add(topBand);
                var listWrap = new VisualElement(); listWrap.style.marginTop = new StyleLength(8f);
                listWrap.style.display = new StyleEnum<DisplayStyle>(_recapFolded ? DisplayStyle.None : DisplayStyle.Flex);
                Label foldChevron = null;
                var headBtn = MakeRecapRowButton(look.CloseBg, () => { _recapFolded = !_recapFolded; listWrap.style.display = new StyleEnum<DisplayStyle>(_recapFolded ? DisplayStyle.None : DisplayStyle.Flex); if (foldChevron != null) foldChevron.text = _recapFolded ? "펼치기 ▼" : "접기 ▲"; });
                headBtn.Add(GoalLabel("최근 경기", 19f, look.Text, bold: true));
                var cntLbl = GoalLabel("  ·  최근 " + ScoreText(_recapMatches.Count) + "경기 보관", 18f, look.Accent, bold: true); cntLbl.style.flexGrow = new StyleFloat(1f);
                foldChevron = GoalLabel(_recapFolded ? "펼치기 ▼" : "접기 ▲", 18f, look.Dim, bold: true);
                headBtn.Add(cntLbl); headBtn.Add(foldChevron); sec.Add(headBtn);
                if (_recapMatches.Count == 0) listWrap.Add(GoalLabel("이번 실행에서 끝난 경기가 아직 없습니다. 경기가 끝나면 결과 카드와 전반 요약이 최대 5경기까지 남습니다.", 18f, look.Dim, bold: false));
                else for (int i = 0; i < _recapMatches.Count; i++) listWrap.Add(BuildInFmRecapMatchRow(_recapMatches[i], look, edge));
                sec.Add(listWrap); page.Add(sec);
                _recapPanelMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            }
            catch (Exception e) { _recapBroken = true; try { Plugin.L.LogWarning("In-FM recap (lab) panel section disabled after an error: " + e.Message); } catch (Exception) { } }
        }
        private Button MakeRecapRowButton(Color bg, Action onClick) {
            var b = MakeButton("", bg, onClick);
            b.style.marginLeft = b.style.marginRight = b.style.marginTop = b.style.marginBottom = new StyleLength(0f);
            b.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); b.style.alignItems = new StyleEnum<Align>(Align.Center);
            Pad(b, 12f, 8f); return b;
        }
        private VisualElement BuildInFmRecapMatchRow(RecapMatchEntry e, InFmLook look, Color edge) {
            var wrap = new VisualElement(); wrap.style.marginTop = new StyleLength(6f);
            bool open = _recapExpandedKey == e.Key;
            var detail = new VisualElement(); detail.style.marginTop = new StyleLength(6f);
            detail.style.display = new StyleEnum<DisplayStyle>(open ? DisplayStyle.Flex : DisplayStyle.None);
            if (open) PopulateInFmRecapDetail(detail, e, look, edge);
            Label arrow = null;
            var rowBtn = MakeRecapRowButton(look.CloseBg, () => { bool nowOpen = detail.style.display != DisplayStyle.Flex; _recapExpandedKey = nowOpen ? e.Key : null; if (nowOpen && detail.childCount == 0) PopulateInFmRecapDetail(detail, e, look, edge); detail.style.display = new StyleEnum<DisplayStyle>(nowOpen ? DisplayStyle.Flex : DisplayStyle.None); if (arrow != null) arrow.text = nowOpen ? "▲" : "▼"; });
            Color badgeBg = e.ResTone > 0 ? new Color(0.20f, 0.72f, 0.44f, 0.24f) : e.ResTone < 0 ? new Color(0.89f, 0.33f, 0.33f, 0.24f) : new Color(0.48f, 0.52f, 0.58f, 0.24f);
            Color badgeFg = e.ResTone > 0 ? new Color(0.36f, 0.90f, 0.58f, 1f) : e.ResTone < 0 ? look.CancelEdge : look.Text;
            var badge = new VisualElement { pickingMode = PickingMode.Ignore }; badge.style.backgroundColor = new StyleColor(badgeBg); badge.style.marginRight = new StyleLength(10f); Round(badge, 4f); Pad(badge, 8f, 2f); badge.Add(GoalLabel(e.ResText, 18f, badgeFg, bold: true));
            var score = GoalLabel(e.ScoreLine, 19f, look.Accent, bold: true); score.style.marginRight = new StyleLength(12f);
            var opp = GoalLabel(e.OppLine + (e.Comp.Length > 0 ? "  ·  " + e.Comp : ""), 18f, look.Text, bold: false); opp.style.flexGrow = opp.style.flexShrink = new StyleFloat(1f);
            var dt = GoalLabel(e.DateText, 18f, look.Dim, bold: false); dt.style.marginLeft = dt.style.marginRight = new StyleLength(10f);
            arrow = GoalLabel(open ? "▲" : "▼", 18f, look.Accent, bold: true);
            rowBtn.Add(badge); rowBtn.Add(score); rowBtn.Add(opp); rowBtn.Add(dt); rowBtn.Add(arrow);
            wrap.Add(rowBtn); wrap.Add(detail); return wrap;
        }
        private void PopulateInFmRecapDetail(VisualElement host, RecapMatchEntry e, InFmLook look, Color edge) {
            var grid = new VisualElement(); if (WidePage) grid.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            var ftBox = MakeRecapSubCard(look, edge, WidePage ? 8f : 0f);
            ftBox.Add(GoalLabel("최종 결과  ·  " + (e.Comp.Length > 0 ? e.Comp : e.ScoreLine), 18f, look.Accent, bold: true));
            if (e.HomeGoals.Count > 0 || e.AwayGoals.Count > 0) {
                ftBox.Add(MakeFtSep(look)); var gCols = MakeFtRow(); gCols.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
                var hC = new VisualElement { pickingMode = PickingMode.Ignore }; var aC = new VisualElement { pickingMode = PickingMode.Ignore };
                hC.style.flexGrow = aC.style.flexGrow = new StyleFloat(1f); hC.style.marginRight = new StyleLength(10f);
                for (int i = 0; i < e.HomeGoals.Count; i++) hC.Add(GoalLabel(e.HomeGoals[i], 18f, look.Text, bold: false));
                for (int i = 0; i < e.AwayGoals.Count; i++) aC.Add(GoalLabel(e.AwayGoals[i], 18f, look.Text, bold: false));
                gCols.Add(hC); gCols.Add(aC); ftBox.Add(gCols);
            }
            if (e.MomName.Length > 0) { ftBox.Add(MakeFtSep(look)); ftBox.Add(MakeRecapPersonLine(look, "MOM", look.Accent, e.MomName, e.MomVal, 0f)); }
            if (e.Top3.Count > 0) {
                ftBox.Add(MakeFtSep(look)); ftBox.Add(GoalLabel("우리 평점 TOP 3", 18f, look.Dim, bold: true));
                for (int i = 0; i < e.Top3.Count; i++) { var r = MakeFtRow(); r.style.marginTop = new StyleLength(3f); var nm = GoalLabel(e.Top3[i].Name, 18f, look.Text, bold: false); nm.style.flexGrow = new StyleFloat(1f); r.Add(nm); r.Add(GoalLabel(e.Top3[i].Val, 18f, i == 0 ? look.Accent : look.Text, bold: true)); ftBox.Add(r); }
            }
            if (e.AttLine.Length > 0) { var att = GoalLabel(e.AttLine, 18f, look.Dim, bold: false); att.style.marginTop = new StyleLength(6f); ftBox.Add(att); }
            var htBox = MakeRecapSubCard(look, look.OpponentEdge, 0f); if (!WidePage) htBox.style.marginTop = new StyleLength(6f);
            if (e.Ht == null) { htBox.Add(GoalLabel("전반 종료 요약", 18f, look.Accent, bold: true)); var em = GoalLabel("전반 종료 시점 기록이 없습니다.", 18f, look.Dim, bold: false); em.style.marginTop = new StyleLength(6f); htBox.Add(em); }
            else {
                var hHead = MakeFtRow(); var hTitle = GoalLabel("전반 종료 요약", 18f, look.Accent, bold: true); hTitle.style.flexGrow = new StyleFloat(1f);
                hHead.Add(hTitle); hHead.Add(GoalLabel(e.Ht.ScoreLine, 18f, look.Text, bold: true)); htBox.Add(hHead);
                if (e.Ht.Stats.Count > 0) {
                    htBox.Add(MakeFtSep(look)); Color hBar = e.MineHome ? edge : look.OpponentEdge, aBar = e.MineHome ? look.OpponentEdge : edge;
                    for (int i = 0; i < e.Ht.Stats.Count; i++) {
                        var st = e.Ht.Stats[i]; var sw = new VisualElement { pickingMode = PickingMode.Ignore }; if (i > 0) sw.style.marginTop = new StyleLength(5f);
                        var nums = MakeFtRow(); Try(() => nums.style.justifyContent = new StyleEnum<Justify>(Justify.SpaceBetween));
                        nums.Add(GoalLabel(st.Home, 18f, st.HomeLead ? look.Accent : look.Text, bold: true)); nums.Add(GoalLabel(st.Label, 18f, look.Dim, bold: false)); nums.Add(GoalLabel(st.Away, 18f, st.AwayLead ? look.Accent : look.Text, bold: true));
                        var trk = MakeFtRow(); trk.style.height = new StyleLength(5f); trk.style.marginTop = new StyleLength(2f);
                        var bL = new VisualElement { pickingMode = PickingMode.Ignore }; bL.style.height = new StyleLength(5f); bL.style.marginRight = new StyleLength(2f); bL.style.backgroundColor = new StyleColor(hBar); bL.style.width = new StyleLength(new Length(st.HomePct, LengthUnit.Percent)); Round(bL, 2f);
                        var bR = new VisualElement { pickingMode = PickingMode.Ignore }; bR.style.height = new StyleLength(5f); bR.style.backgroundColor = new StyleColor(aBar); bR.style.width = new StyleLength(new Length(100 - st.HomePct, LengthUnit.Percent)); Round(bR, 2f);
                        trk.Add(bL); trk.Add(bR); sw.Add(nums); sw.Add(trk); htBox.Add(sw);
                    }
                }
                if (e.Ht.BestName.Length > 0 || e.Ht.WarnName.Length > 0 || e.Ht.SubsLine.Length > 0) {
                    htBox.Add(MakeFtSep(look));
                    if (e.Ht.BestName.Length > 0) htBox.Add(MakeRecapPersonLine(look, "최고", look.Accent, e.Ht.BestName, e.Ht.BestVal, 0f));
                    if (e.Ht.WarnName.Length > 0) htBox.Add(MakeRecapPersonLine(look, "주의", look.CancelEdge, e.Ht.WarnName, e.Ht.WarnVal, 4f));
                    if (e.Ht.SubsLine.Length > 0) { var sb = GoalLabel(e.Ht.SubsLine, 18f, look.Dim, bold: false); sb.style.marginTop = new StyleLength(5f); htBox.Add(sb); }
                }
            }
            grid.Add(ftBox); grid.Add(htBox); host.Add(grid);
        }
        private static VisualElement MakeRecapCardBox(InFmLook look, Color leftEdge, Color bg, float leftW, float rad, float px, float py) {
            var b = new VisualElement(); b.style.backgroundColor = new StyleColor(bg);
            b.style.borderTopWidth = b.style.borderRightWidth = b.style.borderBottomWidth = new StyleFloat(1f);
            b.style.borderTopColor = b.style.borderRightColor = b.style.borderBottomColor = new StyleColor(look.Border);
            b.style.borderLeftWidth = new StyleFloat(leftW); b.style.borderLeftColor = new StyleColor(leftEdge);
            Round(b, rad); Pad(b, px, py); return b;
        }
        private static VisualElement MakeRecapSubCard(InFmLook look, Color leftEdge, float rightMargin) {
            var b = MakeRecapCardBox(look, leftEdge, new Color(0.08f, 0.10f, 0.14f, 0.96f), 3f, 6f, 12f, 10f);
            b.pickingMode = PickingMode.Ignore; b.style.flexGrow = b.style.flexShrink = new StyleFloat(1f); b.style.flexBasis = new StyleLength(0f);
            if (rightMargin > 0f) b.style.marginRight = new StyleLength(rightMargin);
            return b;
        }
        private VisualElement MakeRecapPersonLine(InFmLook look, string tag, Color tagCol, string nm, string val, float top) {
            var r = MakeFtRow(); if (top > 0f) r.style.marginTop = new StyleLength(top);
            var t = GoalLabel(tag, 18f, tagCol, bold: true); t.style.marginRight = new StyleLength(8f);
            var n = GoalLabel(nm, 18f, look.Text, bold: true); n.style.flexGrow = new StyleFloat(1f);
            r.Add(t); r.Add(n); r.Add(GoalLabel(val, 18f, look.Accent, bold: true)); return r;
        }
        private void LogInFmRecapMinute(DateTime now) {
            if (_recapLogAt == DateTime.MinValue) { _recapLogAt = now; return; }
            if ((now - _recapLogAt).TotalSeconds < 60) return;
            if (_recapOn && _recapFrames > 0) {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM recap (lab) last minute: frames {_recapFrames}, captured {_recapCaptured}, our work avg {_recapTicks * 1e6 / f / _recapFrames:0.0} µs/frame, worst {_recapTicksMax * 1000.0 / f:0.00} ms, panel build {(_recapPanelMs < 0 ? "-" : _recapPanelMs.ToString("0.00"))} ms.");
            }
            _recapLogAt = now; _recapTicks = _recapTicksMax = _recapFrames = 0;
        }
    }
}
