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
            public string MatchPair, ScoreLine, ShortScore, BestName, BestVal, WarnName, WarnVal, SubsLine;
            public readonly List<(string Label, string Home, string Away, (float Home, float Away) Extent, bool HomeLead, bool AwayLead)> Stats = new(4);
        }
        private sealed class RecapMatchEntry {
            public string Key, PairKey, HomeClub, AwayClub, ResText, ScoreLine, OppLine, DateText, Comp, MomName, MomVal, AttLine;
            public int ResTone;
            public bool MineHome;
            public readonly List<FtGoalRow> HomeGoals = new(8), AwayGoals = new(8);
            public readonly List<string> HomeReds = new(3), AwayReds = new(3);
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
                    if (!_ifAside && !InFmStatsHeld && IsHalfTimePeriod(raw.Period)) CaptureInFmRecapHt(HoldForSpoiler(now, raw), LiveMatch.MatchNow);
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
            snap.ShortScore = string.IsNullOrWhiteSpace(c.Hs) || string.IsNullOrWhiteSpace(c.As) ? null
                : ScoreText(Whole(c.Hs)) + "–" + ScoreText(Whole(c.As));
            snap.ScoreLine = ShortClub(c.Home) + " " + (snap.ShortScore ?? "집계 중") + " " + ShortClub(c.Away);
            snap.Stats.Clear();
            for (int i = 0; i < HtStatDefs.Length; i++) {
                var def = HtStatDefs[i];
                var stat = HtStatOf(d, i);
                if (!stat.Any) continue;
                snap.Stats.Add((ChartStatGap(stat, ShortenLookBStatLabel(def.Label)), StatSide(stat, true), StatSide(stat, false), ChartExtents(stat),
                    c.MineHome && stat.HomeLead, !c.MineHome && stat.AwayLead));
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
            int hs = Whole(d.hs), @as = Whole(d.@as); ResolveFtOutcome(d, hs, @as, out int tone, out string resTxt, out string pkTxt);
            e.MineHome = d.mineHome; e.ResTone = tone; e.ResText = resTxt;
            e.ScoreLine = ShortClub(d.home) + " " + ScoreText(hs) + " - " + ScoreText(@as) + " " + ShortClub(d.away) + pkTxt;
            e.HomeClub = d.home; e.AwayClub = d.away;
            e.OppLine = (d.mineHome ? "홈 · vs " : "원정 · vs ") + ShortClub(d.mineHome ? d.away : d.home);
            string rawDate = (d.date ?? "").Trim(); e.DateText = rawDate.Length >= 10 ? rawDate.Substring(0, 10) : rawDate;
            e.Comp = (d.comp ?? "").Trim();
            CollectFtSides(d, e.HomeGoals, e.AwayGoals, e.HomeReds, e.AwayReds);
            PickFtTop3(d.mineHome ? d.hMen : d.aMen, out var m1, out var m2, out var m3);
            e.MomName = !string.IsNullOrWhiteSpace(d.potm) ? ShortPerson(d.potm) : (m1 != null ? ShortPerson(m1.name) : "");
            double? momR = d.potmRating ?? FindManRating(d.hMen, d.aMen, d.potm) ?? m1?.rating;
            e.MomVal = momR is double mr && mr > 0 ? mr.ToString("0.0", CultureInfo.InvariantCulture) : "";
            e.Top3.Clear(); AddRecapTop(e.Top3, 1, m1); AddRecapTop(e.Top3, 2, m2); AddRecapTop(e.Top3, 3, m3);
            e.AttLine = d.att is int att && att > 0 ? "관중 " + att.ToString("N0", CultureInfo.InvariantCulture) + "명" : "";
        }

        private static void AddRecapTop(List<(string Name, string Val)> dst, int rank, LiveMatch.Man m) {
            if (m != null) dst.Add((rank.ToString(CultureInfo.InvariantCulture) + ". " + ShortPerson(m.name), m.rating is double r ? r.ToString("0.0", CultureInfo.InvariantCulture) : "-"));
        }
        private WeakReference<VisualElement> _paletteRecap;
        private void RefreshRecapPalette()
        {
            if (!Plugin.RecapOnly)
            {
                _reviewThemeOverride = false;
                // Defer to the outer UI tick. A settings refresh may come from the report itself.
                _reviewPaletteDirty = _open;
                return;
            }
            if (!_open || _paletteRecap == null || !_paletteRecap.TryGetTarget(out var host) || host.parent == null) return;
            host.Clear();
            if (_recapOn && !_recapBroken) RenderInFmRecap(host);
        }
        private void AddInFmRecapSection(VisualElement page) {
            if (_recapBroken || page == null) return;
            if (DateTime.UtcNow >= _ifNextSwitch) { _ifNextSwitch = DateTime.UtcNow.AddSeconds(3); try { SyncInFmSwitches(); } catch (Exception) { } }
            if (!_recapOn) return;
            var host = new VisualElement();
            page.Add(host);
            _paletteRecap = new WeakReference<VisualElement>(host);
            RenderInFmRecap(host);
        }
        private void RenderInFmRecap(VisualElement page) {
            long t0 = Stopwatch.GetTimestamp();
            try {
                if (!string.IsNullOrWhiteSpace(_model?.Club)) SyncRecapClubOwner(ShortClub(_model.Club));
                var look = _igLook.Modern ? _igLook : Set51.Standard;
                var edge = look.ResolveClubEdge(Set51.Club(TryGetOurClubColor() ?? look.ClubEdge));
                var sec = MakeRecapCardBox(edge, look.Bg, 12f, 10f);
                sec.style.marginTop = new StyleLength(10f);
                var listWrap = new VisualElement(); listWrap.style.marginTop = new StyleLength(8f);
                listWrap.style.display = new StyleEnum<DisplayStyle>(_recapFolded ? DisplayStyle.None : DisplayStyle.Flex);
                Label foldChevron = null;
                var headBtn = MakeRecapRowButton(look.Id == "muk" ? Set51.Head : look.Head, () => { _recapFolded = !_recapFolded; listWrap.style.display = new StyleEnum<DisplayStyle>(_recapFolded ? DisplayStyle.None : DisplayStyle.Flex); if (foldChevron != null) foldChevron.text = _recapFolded ? "펼치기 ▼" : "접기 ▲"; });
                headBtn.Add(GoalLabel("최근 경기", 19f, look.HeadText, bold: true));
                var cntLbl = GoalLabel("  ·  최근 " + ScoreText(_recapMatches.Count) + "경기 보관", 18f, look.HeadAccent, bold: true); cntLbl.style.flexGrow = new StyleFloat(1f);
                foldChevron = GoalLabel(_recapFolded ? "펼치기 ▼" : "접기 ▲", 18f, look.Id == "b" ? look.HeadText : look.Dim, bold: true);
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
            b.style.borderTopWidth = b.style.borderBottomWidth = b.style.borderLeftWidth = b.style.borderRightWidth = new StyleFloat(0f);
            Round(b, 2f); Pad(b, 10f, 7f); return b;
        }
        private VisualElement BuildInFmRecapMatchRow(RecapMatchEntry e, InFmLook look, Color edge) {
            var wrap = new VisualElement(); wrap.style.marginTop = new StyleLength(6f);
            bool open = _recapExpandedKey == e.Key;
            var detail = new VisualElement(); detail.style.marginTop = new StyleLength(6f);
            detail.style.display = new StyleEnum<DisplayStyle>(open ? DisplayStyle.Flex : DisplayStyle.None);
            if (open) PopulateInFmRecapDetail(detail, e, look, edge);
            Label arrow = null;
            var rowBtn = MakeRecapRowButton(look.Cell, () => { bool nowOpen = detail.style.display != DisplayStyle.Flex; _recapExpandedKey = nowOpen ? e.Key : null; if (nowOpen && detail.childCount == 0) PopulateInFmRecapDetail(detail, e, look, edge); detail.style.display = new StyleEnum<DisplayStyle>(nowOpen ? DisplayStyle.Flex : DisplayStyle.None); if (arrow != null) arrow.text = nowOpen ? "▲" : "▼"; });
            Color badgeBg = e.ResTone > 0 ? Set51.Mint : e.ResTone < 0 ? Set51.Red : Set51.Muted;
            BroadcastKey(rowBtn, badgeBg, 4f);
            var badge = GoalLabel(e.ResText, 18f, Set51.Ink, bold: true);
            badge.style.backgroundColor = new StyleColor(badgeBg);
            badge.style.marginRight = new StyleLength(10f);
            badge.style.flexShrink = new StyleFloat(0f);
            Round(badge, 4f); Pad(badge, 8f, 2f);
            var score = GoalLabel(e.ScoreLine, 22f, look.Accent, bold: true); score.style.marginRight = new StyleLength(12f);
            string context = WidePage ? (e.MineHome ? "홈" : "원정") : e.OppLine;
            if (e.Comp.Length > 0) context += "  ·  " + e.Comp;
            if (WidePage && e.Ht?.ShortScore != null) context += "  ·  전반 " + e.Ht.ShortScore;
            if (WidePage && e.Top3.Count > 0) context += "  ·  팀 최고 " + e.Top3[0].Name + " " + e.Top3[0].Val;
            var opp = GoalLabel(context, WidePage ? 16f : 18f, look.Text, bold: false);
            opp.style.minWidth = new StyleLength(0f);
            opp.style.flexGrow = opp.style.flexShrink = new StyleFloat(1f);
            var dt = GoalLabel(e.DateText, 18f, look.Dim, bold: false); dt.style.marginLeft = dt.style.marginRight = new StyleLength(10f);
            arrow = GoalLabel(open ? "▲" : "▼", 18f, look.Accent, bold: true);
            rowBtn.Add(badge); rowBtn.Add(score); rowBtn.Add(opp); rowBtn.Add(dt); rowBtn.Add(arrow);
            wrap.Add(rowBtn); wrap.Add(detail); return wrap;
        }
        private void PopulateInFmRecapDetail(VisualElement host, RecapMatchEntry e, InFmLook look, Color edge) {
            var grid = new VisualElement(); if (WidePage) grid.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            var ftBox = MakeRecapSubCard(look, edge, WidePage ? 8f : 0f);
            ftBox.Add(GoalLabel("최종 결과  ·  " + (e.Comp.Length > 0 ? e.Comp : e.ScoreLine), 18f, look.Accent, bold: true));
            var sidesWrap = new VisualElement { pickingMode = PickingMode.Ignore };
            using (TimeHitch("ft", nameof(RebuildFtSidesDom)))
                RebuildFtSidesDom(sidesWrap, look, edge, e.MineHome, e.HomeClub, e.AwayClub, e.HomeGoals, e.AwayGoals, e.HomeReds, e.AwayReds);
            ftBox.Add(sidesWrap);
            if (e.MomName.Length > 0) { ftBox.Add(MakeFtSep(look)); ftBox.Add(MakeRecapPersonLine(look, "오늘의 선수", look.Accent, e.MomName, e.MomVal, 0f)); }
            if (e.Top3.Count > 0) {
                ftBox.Add(MakeFtSep(look)); ftBox.Add(GoalLabel("우리 평점 상위 3명", 18f, look.Dim, bold: true));
                for (int i = 0; i < e.Top3.Count; i++) { var r = MakeFtRow(); r.style.marginTop = new StyleLength(3f); var nm = GoalLabel(e.Top3[i].Name, 18f, look.Text, bold: false); nm.style.flexGrow = new StyleFloat(1f); r.Add(nm); r.Add(GoalLabel(e.Top3[i].Val, 18f, i == 0 ? look.Accent : look.Text, bold: true)); ftBox.Add(r); }
            }
            if (e.AttLine.Length > 0) { var att = GoalLabel(e.AttLine, 18f, look.Dim, bold: false); att.style.marginTop = new StyleLength(6f); ftBox.Add(att); }
            var htBox = MakeRecapSubCard(look, look.OpponentEdge, 0f); if (!WidePage) htBox.style.marginTop = new StyleLength(6f);
            if (e.Ht == null) { htBox.Add(GoalLabel("전반 종료 요약", 18f, look.Accent, bold: true)); var em = GoalLabel("전반 종료 시점 기록이 없습니다.", 18f, look.Dim, bold: false); em.style.marginTop = new StyleLength(6f); htBox.Add(em); }
            else {
                var hHead = MakeFtRow(); var hTitle = GoalLabel("전반 종료 요약", 18f, look.Accent, bold: true); hTitle.style.flexGrow = new StyleFloat(1f);
                hHead.Add(hTitle); hHead.Add(GoalLabel(e.Ht.ScoreLine, 18f, look.Text, bold: true)); htBox.Add(hHead);
                if (e.Ht.Stats.Count > 0) {
                    htBox.Add(MakeFtSep(look)); Color hBar = e.MineHome ? look.Accent : ChartOpponent(look), aBar = e.MineHome ? ChartOpponent(look) : look.Accent;
                    for (int i = 0; i < e.Ht.Stats.Count; i++) {
                        var st = e.Ht.Stats[i]; var sw = new VisualElement { pickingMode = PickingMode.Ignore }; if (i > 0) sw.style.marginTop = new StyleLength(5f);
                        var nums = MakeFtRow(); Try(() => nums.style.justifyContent = new StyleEnum<Justify>(Justify.SpaceBetween));
                        nums.Add(GoalLabel(st.Home, 18f, st.HomeLead ? look.Accent : look.Text, bold: true)); nums.Add(GoalLabel(st.Label, 18f, look.Dim, bold: false)); nums.Add(GoalLabel(st.Away, 18f, st.AwayLead ? look.Accent : look.Text, bold: true));
                        var trk = MakeFtRow();
                        trk.style.height = new StyleLength(7f);
                        trk.style.backgroundColor = new StyleColor(look.Cell);
                        var bL = new VisualElement { pickingMode = PickingMode.Ignore };
                        var bR = new VisualElement { pickingMode = PickingMode.Ignore };
                        bL.style.height = bR.style.height = new StyleLength(7f);
                        bL.style.backgroundColor = new StyleColor(hBar);
                        bR.style.backgroundColor = new StyleColor(aBar);
                        int stamp = -1;
                        ChartPair(bL, bR, st.Extent, ref stamp);
                        trk.Add(bL); trk.Add(bR); sw.Add(nums); sw.Add(trk); htBox.Add(sw);
                    }
                }
                if (e.Ht.BestName.Length > 0 || e.Ht.WarnName.Length > 0 || e.Ht.SubsLine.Length > 0) {
                    htBox.Add(MakeFtSep(look));
                    if (e.Ht.BestName.Length > 0) htBox.Add(MakeRecapPersonLine(look, "최고", Set51.Mint, e.Ht.BestName, e.Ht.BestVal, 0f));
                    if (e.Ht.WarnName.Length > 0) htBox.Add(MakeRecapPersonLine(look, "주의", look.CancelEdge, e.Ht.WarnName, e.Ht.WarnVal, 4f));
                    if (e.Ht.SubsLine.Length > 0) { var sb = GoalLabel(e.Ht.SubsLine, 18f, look.Dim, bold: false); sb.style.marginTop = new StyleLength(5f); htBox.Add(sb); }
                }
            }
            grid.Add(ftBox); grid.Add(htBox); host.Add(grid);
        }
        private static VisualElement MakeRecapCardBox(Color edge, Color bg, float px, float py) {
            var b = new VisualElement(); b.style.backgroundColor = new StyleColor(bg);
            Set51.Frame(b, edge, 1f); Pad(b, px, py);
            return b;
        }
        private static VisualElement MakeRecapSubCard(InFmLook look, Color edge, float rightMargin) {
            var b = MakeRecapCardBox(edge, look.Id == "muk" ? Set51.Sub : look.Cell, 12f, 10f);
            b.pickingMode = PickingMode.Ignore; b.style.flexGrow = b.style.flexShrink = new StyleFloat(1f); b.style.flexBasis = new StyleLength(0f);
            if (rightMargin > 0f) b.style.marginRight = new StyleLength(rightMargin);
            return b;
        }
        private VisualElement MakeRecapPersonLine(InFmLook look, string tag, Color tagCol, string nm, string val, float top) {
            var r = MakeFtRow(); if (top > 0f) r.style.marginTop = new StyleLength(top);
            var t = GoalLabel(tag, 17f, Set51.Ink, bold: true);
            t.style.backgroundColor = new StyleColor(tagCol);
            Round(t, 3f); Pad(t, 6f, 1f); t.style.marginRight = new StyleLength(8f);
            var n = GoalLabel(nm, 18f, look.Text, bold: true); n.style.flexGrow = new StyleFloat(1f);
            r.Add(t); r.Add(n); r.Add(GoalLabel(val, 18f, tagCol, bold: true)); return r;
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
