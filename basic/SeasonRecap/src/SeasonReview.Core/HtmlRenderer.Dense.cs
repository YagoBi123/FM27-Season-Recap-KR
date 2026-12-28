using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
namespace SeasonReview
{
    // recap-dense-v1 (jacob 12-12 "너무 다 큼지막해서 눈에안들어와", 먹빛 feel): one clear type scale —
    // 12 / 13.5 / 15 / 18 / 26 / 40 (hero only). Smaller hero, four tiles in one row, two-column facts
    // on wide screens, tighter rows. Comes after every other theme layer so it wins.
    internal sealed partial class HtmlRenderer
    {
        private const string DenseStyles = @"
/* yu5-results-pro */
.y5-results { margin-top:12px; padding-top:12px; border-top:1px solid var(--hair); font-variant-numeric:tabular-nums; }
.y5-rhead,.y5-game>div { display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:12px; color:var(--muted); }
.y5-rhead { flex-wrap:wrap; border-left:3px solid var(--gold); padding-left:8px; margin-bottom:8px; }
.y5-results strong { color:var(--ink); font-size:13px; }
.y5-rgrid { display:grid; gap:6px; grid-template-columns:repeat(auto-fit,minmax(min(100%,124px),1fr)); }
.y5-game { --tone:var(--muted); background:var(--soft); padding:6px 8px; border-top:2px solid var(--tone); }
.y5-game.y5-W { --tone:var(--gain); } .y5-game.y5-L { --tone:var(--cost); }
.y5-game b { color:var(--tone); white-space:nowrap; }
.y5-game strong { min-width:0; overflow-wrap:anywhere; font-weight:600; font-size:12px; }
.y5-game>div+div b { font-size:16px; color:var(--ink); }
/* yu5-player-pro */
.pcd .y5-ranks { background:var(--panel); color:var(--ink); padding:8px; margin:8px -6px 0; font-size:11px; text-align:left; font-variant-numeric:tabular-nums; }
.y5-ranks>span { float:right; color:var(--muted); }
.y5-ranks>strong { color:var(--gold); border-left:2px solid currentColor; padding-left:4px; }
.y5-ranks>div { display:grid; grid-template-columns:auto 1fr auto; text-align:right; gap:4px; margin-top:6px; }
.y5-ranks>div>span:first-child { color:var(--muted); text-align:left; }
.y5-ranks>div>i { grid-column:1/-1; position:relative; background:var(--line); height:3px; }
.y5-ranks i i:first-child { display:block; height:100%; background:var(--gold); }
.y5-ranks i i+i { position:absolute; height:7px; width:1px; top:-2px; background:var(--ink); }
/* yu5-ach-pro */
.badge-near.y5-near { border:none; padding:8px 0; font-variant-numeric:tabular-nums; }
.badge-near.y5-near h4 { display:flex; justify-content:space-between; flex-wrap:wrap; border-left:3px solid var(--gold); padding-left:8px; color:var(--ink); font-size:13px; }
.y5-near h4 span { color:var(--muted); font-size:12px; font-weight:400; }
.y5-near ul,.chal-list.y5-goals { gap:8px; grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr)); }
.y5-near li,.y5-goals li.badge { border:1px solid var(--hair); border-radius:2px; padding:12px; background:var(--soft); }
.y5-near li { display:grid; grid-template-columns:1fr auto; gap:6px; font-size:13px; }
.y5-near li>b { font-size:18px; font-weight:800; }
.y5-near li>span:not(.badge-pop) { grid-column:1/-1; color:var(--muted); font-size:12px; }
.y5-near .badge-bar { position:relative; overflow:visible; height:4px; width:100%; border-radius:0; }
.y5-near .badge-bar>span { border-radius:0; background:var(--gold); }
.y5-near .badge-bar i { position:absolute; top:-3px; height:10px; width:1px; background:var(--ink); }
.y5-goals li.chal-done { background:var(--panel); }
.chal-list.y5-goals .chal-going .chal-state { color:var(--gold); }
.chal-list.y5-goals .chal-done .chal-state { color:var(--gain); }
.chal-list.y5-goals .chal-missed .chal-state { color:var(--cost); }
body { line-height:1.5; }
.hero { min-height:0; gap:22px; padding:24px 30px; }
.hero h1 { font-size:clamp(28px,3.4vw,40px); line-height:1.12; }
.hero h2 { font-size:clamp(15px,1.5vw,18px); font-weight:600; }
.hero-tiles { grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; }
.hero-tiles .tile { padding:10px 12px; }
.tile .value,.hero-tiles .tile .value { font-size:clamp(20px,2vw,26px); }
.pane > p:first-child,.pane > .stamps + p { font-size:14px; line-height:1.55; max-width:760px; }
.pane > h3,.group > h3 { font-size:14px; padding-bottom:7px; }
.facts>div { padding:5px 4px; font-size:13.5px; }
/* facts-col-v1 (jacob 12-16, 주요 출전 명단): a long value no longer squeezes its label to one letter per line */
@media (min-width:521px) { .facts>div { grid-template-columns:minmax(min(6.5em,42%),auto) minmax(min(6em,50%),auto); } }
.facts dt,.facts dd { word-break:keep-all; overflow-wrap:anywhere; }
@media (min-width:1100px) {
 .pane:not(.finance-summary) > .facts,.group:not(.finance-summary) > .facts { max-width:none; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); column-gap:28px; }
 html .page-injuries .pane > .facts { grid-template-columns:repeat(auto-fit,minmax(min(100%,132px),1fr)); column-gap:8px; }
 html .transfer-metrics .facts { grid-template-columns:repeat(5,minmax(0,1fr)); column-gap:10px; }
 html .lineup-split .pane > .facts { grid-template-columns:minmax(0,1fr); }
}
table { font-size:13.5px; } th,td { padding:5px 9px; }
.glance-card { min-height:0; }
.level-title { font-size:18px; }
.level-badge strong { font-size:26px; }
.headline h4 { font-size:15px; }
.rd-conclusion { font-size:19px; font-weight:800; line-height:1.4; overflow-wrap:anywhere; margin-bottom:8px; }
@media (max-width:825px) {
 .hero { padding:20px; min-height:0; }
 .hero-tiles { grid-template-columns:repeat(2,minmax(0,1fr)); }
}
";


        // recap-dual-v3. Derive the short review only from frozen report blocks.
        // Keep every original deep link, joined section, share tool and optional feature.
        private string RdText(string ko, string en) => _doc.Language == "ko" ? ko : en;
        private string RdMissing => "<p class='rd-empty'>" + RdText("기록 없음", "No records") + "</p>";
        private IEnumerable<Block> RdBlocks(string id) =>
            _doc.Sections.Where(s => s.Id == id).SelectMany(s => s.Blocks);
        private IEnumerable<T> RdAll<T>() where T : Block =>
            _doc.Sections.SelectMany(s => s.Blocks).OfType<T>();

        private void WriteReviewDeck(StringBuilder output)
        {
            if (_pages.Count == 0) return;
            bool ko = _doc.Language == "ko", final = _doc.Data?.ReadyForFinalReview == true;
            var labels = Enumerable.Range(0, 8).Select(i => ReportBuilder.ReviewName(i, final, ko)).ToArray();
            var parts = new Action<StringBuilder>[] {
                b => { RdCover(b); RdHome(b); }, RdLeague,
                b => { RdSquad(b); RdEleven(b); if (RdLeaderTable() != null) RdLeaders(b); },
                RdMarket, RdAwards, b => RdBookPreview(b, "fans", "board"),
                b => RdBookPreview(b, "story"), b => RdBookPreview(b, "outlook")
            };
            var h = new StringBuilder();
            h.Append(final ? "<div id='ygr3' class='rd'>" : "<div id='ygr3' class='rd interim'>");
            h.Append("<input class='rd-radio' type='radio' id='rd-gfx' name='ygr3style' value='gfx' checked>")
                .Append("<input class='rd-radio' type='radio' id='rd-data' name='ygr3style' value='data'>");
            for (int i = 0; i < labels.Length; i++)
                h.Append("<input class='rd-radio' type='radio' name='ygr3page' id='rd-p").Append(i)
                    .Append(i == 0 ? "' checked>" : "'>");
            h.Append("<div class='rd-skin'><div class='rd-head'>");
            if (_art.Crest?.Bytes != null) Art(h, _art.Crest, "rd-crest");
            else h.Append("<b class='rd-monogram'>").Append(E(RdInitials(_doc.Club))).Append("</b>");
            h.Append("<strong>").Append(E(_doc.Club ?? _doc.Title)).Append("</strong><span>")
                .Append(E(ReportBuilder.ReviewTitle(_doc.Data, ko))).Append("</span><div class='rd-options'>")
                .Append("<label for='rd-gfx'>").Append(RdText("그래픽형", "Graphic")).Append("</label>")
                .Append("<label for='rd-data'>").Append(RdText("데이터형", "Data")).Append("</label></div>")
                .Append("<a href='#").Append(E(_pages[0].Id)).Append("'>").Append(RdText("전체 보고서", "Full report"))
                .Append(" →</a></div><div class='rd-tabs'>");
            for (int i = 0; i < labels.Length; i++)
                h.Append("<label data-chapter='").Append(ReportBuilder.ReviewKey(i)).Append("' for='rd-p")
                    .Append(i).Append("'><small>0").Append(i + 1).Append("</small>").Append(E(labels[i])).Append("</label>");
            h.Append("</div>");
            for (int i = 0; i < parts.Length; i++)
            {
                h.Append("<section class='rd-page rd-").Append(i).Append("' aria-label='").Append(E(labels[i])).Append("'>");
                var part = new StringBuilder();
                try { parts[i](part); }
                catch (Exception e) { _blockProblems.Add("review-" + (i + 1) + ": " + e); part.Clear(); }
                if (!final)
                {
                    part.Replace(RdMissing, "").Replace("<div class='rd-stack'></div>", "")
                        .Replace("<div class='rd-grid'></div>", "");
                }
                if (ko && _doc.RecapHeadlines.TryGetValue(ReportBuilder.ReviewKey(i), out string conclusion))
                    RdConclusion(h, conclusion);
                if (part.Length == 0) RdBookPreview(h, "now", "summary");
                else h.Append(part);
                h.Append("</section>");
            }
            h.Append("</div></div>");
            output.Append(h);
        }

        // A short preview never duplicates a full article, its interactive controls or its IDs.
        private void RdBookPreview(StringBuilder h, params string[] ids)
        {
            var data = _doc.Data;
            RdOpen(h, ReportBuilder.ReviewName(ids[0] switch { "fans" => 5, "story" => 6, "outlook" => 7, _ => 0 },
                data?.ReadyForFinalReview == true, _doc.Language == "ko"));
            int shown = 0;
            void Pair(string key, string value)
            {
                if (shown >= 12 || string.IsNullOrWhiteSpace(value)) return;
                h.Append("<div class='rd-pair'><span>").Append(E(key)).Append("</span><b>")
                    .Append(E(value)).Append("</b></div>");
                shown++;
            }
            if (ids[0] == "outlook" && data != null && !data.ReadyForFinalReview)
                foreach (var game in data.Upcoming.Take(6))
                    Pair(game.Date?.ToString("MM.dd") ?? game.Competition, game.Opponent);
            foreach (var id in ids)
            {
                foreach (var item in RdBlocks(id))
                {
                    if (item is Newspaper paper)
                    {
                        Pair(paper.Headline, paper.Subhead ?? paper.Lead);
                    }
                    else if (item is Facts facts)
                        foreach (var (field, textValue) in facts.Items) Pair(field, textValue);
                    else if (item is Paragraph text) Pair("", text.Text);
                    else if (item is Table table)
                        foreach (var cells in table.Rows.Take(4)) Pair(cells.FirstOrDefault(), string.Join(" · ", cells.Skip(1)));
                    if (shown >= 12) break;
                }
                var source = _doc.Sections.FirstOrDefault(s => s.Id == id);
                if (source != null)
                    h.Append("<p><a href='#").Append(E(source.Id)).Append("'>")
                        .Append(E(source.TabLabel ?? source.Title)).Append(" →</a></p>");
            }
            if (shown == 0 && data != null) Pair(data.Club, data.Division ?? data.Season);
            h.Append("</div>");
        }

        private static void RdConclusion(StringBuilder h, string text)
        {
            h.Append("<div class='rd-conclusion'>").Append(E(text)).Append("</div>");
        }

        private static string RdInitials(string value)
        {
            if (string.IsNullOrWhiteSpace(value)) return "–";
            return string.Concat(value.Trim().Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries)
                .Take(2).Select(x => StringInfo.GetNextTextElement(x))).ToUpperInvariant();
        }

        private static void RdOpen(StringBuilder h, string title)
        {
            h.Append("<div class='rd-box'><h3>").Append(E(title)).Append("</h3>");
        }

        private void RdCover(StringBuilder h)
        {
            var chart = RdAll<SeasonChart>().FirstOrDefault(c => c.Rounds.Count > 0);
            h.Append("<div class='rd-intro'><strong>").Append(E(_doc.Banner ?? _doc.CoverTitle))
                .Append("</strong><span>").Append(E(_doc.Subtitle)).Append("</span></div>");
            if (!string.IsNullOrEmpty(_doc.Notice)) h.Append("<p class='rd-notice'>").Append(E(_doc.Notice)).Append("</p>");
            h.Append("<div class='rd-metrics'>");
            int i = 0;
            foreach (var (key, value) in _doc.Tiles)
            {
                string note = i < _doc.TileNotes.Count ? _doc.TileNotes[i] : null;
                h.Append("<div><span>").Append(E(key)).Append("</span><b>").Append(E(value)).Append("</b>")
                    .Append("<small>").Append(E(note)).Append("</small></div>");
                i++;
            }
            h.Append("</div><div class='rd-grid'><div class='rd-stack'>");
            if (chart != null)
            {
                RdOpen(h, chart.Title);
                if (chart.HasPositions) WritePositionPlot(h, chart);
                else WritePointsPlot(h, chart);
                h.Append("</div>");
            }
            if (RdAll<Keywords>().FirstOrDefault(k => k.Items.Count > 0) is { } tags) Block(h, tags);
            h.Append("</div><div class='rd-stack'>");
            if (chart != null && chart.Summary.Items.Count > 0)
            {
                RdOpen(h, RdText("시즌 기록", "Season record"));
                Block(h, chart.Summary);
                h.Append("</div>");
            }
            if (_doc.Share is { } card && card.Players.Any())
            {
                RdOpen(h, RdText("주요 선수", "Key players"));
                foreach (var p in card.Players)
                    h.Append("<div class='rd-pair'><span>").Append(E(p.Label)).Append("</span><b>")
                        .Append(E(p.Name)).Append("</b><strong>").Append(E(p.Value)).Append("</strong></div>");
                h.Append("</div>");
            }
            else if (RdAll<SeasonMvp>().FirstOrDefault() is { } mvp) Block(h, mvp);
            h.Append("</div></div>");
            if (chart == null && i == 0 && _doc.Share == null) h.Append(RdMissing);
        }

        private List<Pitch> RdPitches() => RdBlocks("lineup").OfType<Pitch>()
            .Concat(RdAll<Pitch>()).Distinct().Where(p => p.Lines.Count > 0).ToList();
        private static bool RdCaption(Pitch p, params string[] keys) =>
            keys.Any(key => (p.Caption ?? "").IndexOf(key, StringComparison.OrdinalIgnoreCase) >= 0);

        private void RdField(StringBuilder h, Pitch p, Pitch other = null)
        {
            var faces = RdAll<PlayerCards>().SelectMany(c => c.Cards)
                .Where(c => !string.IsNullOrEmpty(c.Name) && c.Portrait?.Bytes != null)
                .GroupBy(c => c.Name).Where(g => g.Count() == 1).ToDictionary(g => g.Key, g => g.First().Portrait);
            var allNames = p.Lines.SelectMany(r => r).Select(s => s.Name).ToList();
            RdOpen(h, p.Caption);
            h.Append("<div class='rd-field'>");
            int index = 0;
            foreach (var line in p.Lines)
            {
                h.Append("<div class='rd-line'>");
                var slots = line.OrderBy(s => s.X).ToList();
                for (int n = 0; n < slots.Count; n++)
                {
                    var slot = slots[n];
                    bool changed = false;
                    if (other != null)
                    {
                        // Compare like-for-like slots only when the tactical rows match.
                        // On different formations, mark only players absent from the other XI.
                        var counterpart = other.Lines.Skip(index).FirstOrDefault();
                        changed = counterpart != null && other.Lines.Count == p.Lines.Count && counterpart.Count() == slots.Count
                            ? counterpart.OrderBy(s => s.X).ElementAt(n).Name != slot.Name
                            : !other.Lines.SelectMany(r => r).Any(s => s.Name == slot.Name);
                    }
                    // form-all-v1: a man alone in his line stands on his own side (a left holder used to be drawn dead centre)
                    string off = slots.Count == 1 && Math.Abs(slot.X - 50f) > 1f
                        ? " style='position:relative;left:" + (slot.X - 50f).ToString("0", CultureInfo.InvariantCulture) + "%'" : "";
                    h.Append("<div class='rd-man").Append(changed ? " rd-diff" : "").Append('\'').Append(off).Append('>');
                    if (!string.IsNullOrEmpty(slot.Name) && faces.TryGetValue(slot.Name, out var portrait)
                        && allNames.Count(name => name == slot.Name) == 1)
                        Art(h, portrait, "rd-face");
                    else KitShirt(h, slot.Number);
                    h.Append("<b title='").Append(E(slot.Name)).Append("'>").Append(E(slot.Name)).Append("</b>")
                        .Append("<small>").Append(E(slot.Rating ?? "–")).Append("</small></div>");
                }
                h.Append("</div>");
                index++;
            }
            h.Append("</div></div>");
        }

        private void RdEleven(StringBuilder h)
        {
            var fields = RdPitches();
            var best = fields.FirstOrDefault(p => RdCaption(p, "best", "베스트", "최우수", "최고")) ?? fields.LastOrDefault();
            var mvp = RdAll<SeasonMvp>().FirstOrDefault();
            h.Append("<div class='rd-grid'>");
            if (best != null) RdField(h, best); else h.Append(RdMissing);
            h.Append("<div class='rd-stack'>");
            if (mvp != null) Block(h, mvp); else h.Append(RdMissing);
            if (best != null)
            {
                RdOpen(h, RdText("공격 포인트", "Goals + assists"));
                var selected = best.Lines.SelectMany(r => r).Where(s => !string.IsNullOrWhiteSpace(s.Name) && s.Name != "-")
                    .OrderByDescending(s => s.Goals + s.Assists).ToList();
                double max = Math.Max(1, selected.Select(s => s.Goals + s.Assists).DefaultIfEmpty(0).Max());
                foreach (var p in selected)
                    h.Append("<div class='rd-stat'><span>").Append(E(p.Name)).Append("</span><i><i style='width:")
                        .Append(F(100.0 * p.Goals / max)).Append("%'></i><i style='width:").Append(F(100.0 * p.Assists / max))
                        .Append("%'></i></i><b>").Append(p.Goals).Append("</b><b>").Append(p.Assists).Append("</b></div>");
                h.Append("<p class='rd-note'>").Append(RdText("왼쪽 수치는 득점, 오른쪽은 도움", "Goals on the left, assists on the right")).Append("</p></div>");
            }
            h.Append("</div></div>");
            // xi-data-html-v1 (jacob 12-18 '브라우저모드도 더 확인'): 데이터형 adds the XI's own rows from the squad table
            //   (출전 시간 bars, 평점, 나이 marks come from RdTable), like the app's 데이터형 page and Ctrl+F6.
            if (best == null) return;
            var names = best.Lines.AsEnumerable().Reverse().SelectMany(r => r.OrderBy(s => s.X))
                .Select(s => s.Name?.Trim()).Where(n => !string.IsNullOrWhiteSpace(n) && n != "-").ToList();
            var squad = RdBlocks("players").OfType<Table>().FirstOrDefault(t => t.Rows.Count > 0 && t.Headers.Length >= 4 &&
                names.Count(n => t.Rows.Any(r => r.Contains(n))) >= Math.Min(3, names.Count));
            if (squad == null) return;
            var ids = new List<int>();
            foreach (var n in names)
            {
                int at = squad.Rows.FindIndex(r => r.Contains(n));
                if (at < 0)
                {
                    string last = n.Split(' ')[^1];
                    var hits = Enumerable.Range(0, squad.Rows.Count).Where(i => !squad.GroupRows.Contains(i) &&
                        squad.Rows[i].Any(c => c != null && c.Trim().Split(' ')[^1] == last)).ToList();
                    if (hits.Count == 1) at = hits[0];
                }
                if (at >= 0 && !ids.Contains(at)) ids.Add(at);
            }
            if (ids.Count == 0) return;
            h.Append("<div class='rd-dataonly'>");
            RdOpen(h, RdText("선발 상세 기록", "Starting XI in detail"));
            RdTable(h, squad, ids);
            h.Append("</div></div>");
        }

        // rd-home-v1 (jacob 12-19 'DD'): the browser recap gets Ctrl+F6's 8th page 홈 리포트 from the same
        //   RecapRcx.HomeView projection (no second season read). The Yagobi ballot line stays panel-only.
        private void RdHome(StringBuilder h)
        {
            var v = new RecapRcx.HomeView(_doc, new RecapRcx.FlowView(_doc));
            string who = string.Join(" · ", new[] { v.Club, _doc.Data?.Division, _doc.Season }.Where(x => !string.IsNullOrWhiteSpace(x)));
            h.Append("<div class='rd-intro'><strong>").Append(E(who.Length == 0 ? RdText("홈 리포트", "Home report") : who))
                .Append("</strong><span>").Append(RdText("목표 · 홈과 원정 · 시즌 흐름 · 최근 경기", "Goal · home and away · months · recent form")).Append("</span></div>");
            h.Append("<div class='rd-home'>");
            string P(string text, string cls = null) => "<p" + (cls == null ? "" : " class='" + cls + "'") + ">" + E(text) + "</p>";
            string N(double x) => x.ToString("0.00", CultureInfo.InvariantCulture);
            string Ink(char r) => r == 'W' ? "w" : r == 'L' ? "l" : "d";
            void Scores(MatchResult[] games, bool outcome)
            {
                if (games.Length == 0) return;
                h.Append("<div class='rh-scores'>");
                foreach (var g in games)
                    h.Append("<span class='rh-").Append(Ink(g.Outcome)).Append("'>").Append(g.GoalsFor).Append('–').Append(g.GoalsAgainst)
                        .Append(outcome ? " " + (g.Outcome == 'W' ? "승" : g.Outcome == 'L' ? "패" : "무") : "").Append("</span>");
                h.Append("</div>");
            }

            // 목표와의 거리
            RdOpen(h, RdText("목표와의 거리", "Distance to target"));
            if (v.Position.HasValue || v.Points.HasValue)
                h.Append("<div class='rh-big'>").Append(v.Position is int place ? "<b>" + place + "위</b>" : "")
                    .Append(v.Points is int pts ? "<b class='rh-gold'>" + pts + "점</b>" : "").Append("</div>");
            if (string.IsNullOrWhiteSpace(v.Goal)) h.Append(P("확인된 이사회 리그 목표가 없어요.", "rd-note"));
            else
            {
                h.Append(P("이사회 목표 · " + v.Goal, "rd-note"));
                if (v.Target is int aim && v.Position is int here)
                {
                    int distance = aim - here;
                    h.Append("<p class='rh-line rh-").Append(distance >= 0 ? "w" : "l").Append("'>").Append(E($"목표 {aim}위 추정 · " +
                        (distance == 0 ? "현재 순위와 같아요" : $"현재 {Math.Abs(distance)}계단 " + (distance > 0 ? "위" : "아래")))).Append("</p>");
                }
            }
            if (v.Rail.Length > 0)
            {
                h.Append("<div class='rh-rail'>");
                for (int i = 0; i < v.Rail.Length; i++)
                {
                    int rank = i + 1;
                    h.Append("<i class='").Append(v.Position == rank ? "me" : "z-" + (string.IsNullOrEmpty(v.Rail[i]) ? "none" : E(v.Rail[i])))
                        .Append(v.Target == rank ? " aim" : "").Append("' title='").Append(rank).Append("위'>")
                        .Append(v.Position == rank || rank == 1 || rank == v.Rail.Length ? rank.ToString(CultureInfo.InvariantCulture) : "").Append("</i>");
                }
                h.Append("</div>");
                string ZoneName(string z) => z switch
                {
                    "champion" => "우승", "up" => "승격", "playoff" => "플레이오프", "down" => "강등",
                    "europe" => "대륙 대회", "europe2" => "대륙 대회 2", "europe3" => "대륙 대회 3", _ => null
                };
                h.Append("<p class='rh-legend'>");
                if (v.Target.HasValue) h.Append("<span class='aim'>목표선(추정)</span>");
                foreach (var z in v.Rail.Distinct().Where(z => ZoneName(z) != null))
                    h.Append("<span><i class='z-").Append(E(z)).Append("'></i>").Append(E(ZoneName(z))).Append("</span>");
                h.Append("</p>");
            }
            else h.Append(P("전체 순위표가 확인되지 않아 순위 띠를 표시할 수 없어요.", "rd-note"));
            h.Append("</div>");

            // 홈 요새 · 원정 군단
            RdOpen(h, RdText("홈 요새 · 원정 군단", "Home and away"));
            if (v.Home.Played + v.Away.Played == 0) h.Append(P("홈과 원정 공식전 기록이 없어요.", "rd-note"));
            else
            {
                h.Append("<div class='rh-sides'>");
                foreach (var (name, site) in new[] { ("홈", v.Home), ("원정", v.Away) })
                {
                    h.Append("<div>");
                    if (site.Played == 0) { h.Append(P(name + " 공식전 기록이 없어요.", "rd-note")).Append("</div>"); continue; }
                    int steps = site.Level.HasValue ? site.Level.Value + 1 : site.LeaguePlayed;
                    h.Append("<small>").Append(E(name)).Append(" 승률</small><b class='rh-pct'>").Append(site.WinPercent).Append("%</b>")
                        .Append("<p class='rh-line'>").Append(E($"{site.Won}승 {site.Drawn}무 {site.Lost}패")).Append("<span>")
                        .Append(N(site.Ppg)).Append("점</span></p>");
                    Scores(site.Recent, false);
                    h.Append("<div class='rh-meter").Append(site.Level.HasValue ? " on" : "").Append("'>");
                    for (int i = 0; i < 5; i++) h.Append(i < steps ? "<i class='f'></i>" : "<i></i>");
                    h.Append("</div><p class='rh-line'><b class='rh-gold'>").Append(E(site.Level.HasValue ? site.Grade : "리그 등급 준비"))
                        .Append("</b><span>").Append(site.Level.HasValue ? $"{steps} / 5" : $"{steps}/5경기").Append("</span></p></div>");
                }
                h.Append("</div>").Append(P("승점은 경기당 평균 · 등급은 리그 5경기부터", "rd-note"));
            }
            h.Append("</div>");

            // 시즌 흐름
            RdOpen(h, RdText("시즌 흐름", "Season by month"));
            if (v.Months.Length == 0) h.Append(P("날짜가 확인된 공식전이 없어요.", "rd-note"));
            else
            {
                h.Append("<div class='rh-months'>");
                foreach (var m in v.Months)
                    h.Append("<div><b>").Append(m.Month).Append("월</b><b class='rh-").Append(m.Ppg >= 2 ? "w" : m.Ppg < 1 ? "l" : "d").Append("'>")
                        .Append(E(m.Weather)).Append("</b><small>").Append(E($"{m.Won}승 {m.Drawn}무 {m.Lost}패")).Append("</small>")
                        .Append(m.Position is int rank ? "<span" + (m.Current ? " class='rh-gold'" : "") + ">" + (m.Current ? "현재 " : "월말 ") + rank + "위</span>"
                            : "<small>평균 " + N(m.Ppg) + "</small>").Append("</div>");
                h.Append("</div><p class='rh-line'>");
                if (v.BestMonth is int best) h.Append("<b class='rh-gold'>최고의 달 ").Append(best).Append("월</b>");
                if (v.Months.Length >= 2 && v.Months[^2].Position is int before && v.Months[^1].Position is int after)
                {
                    int shift = before - after;
                    h.Append("<span class='rh-").Append(shift == 0 ? "d" : shift > 0 ? "w" : "l").Append("'>")
                        .Append(E(shift == 0 ? "리그 순위 유지" : $"리그 {Math.Abs(shift)}계단 " + (shift > 0 ? "상승" : "하락"))).Append("</span>");
                }
                h.Append("</p>");
            }
            h.Append("</div>");

            // 최근 N경기
            int n = v.Recent.Length;
            RdOpen(h, n == 0 ? RdText("최근 경기", "Recent games") : RdText($"최근 {n}경기", $"Last {n} games"));
            if (n == 0) h.Append(P(v.RecentReason, "rd-note"));
            else
            {
                int wins = v.Recent.Count(g => g.Outcome == 'W'), draws = v.Recent.Count(g => g.Outcome == 'D');
                h.Append("<p class='rh-line'><b>").Append(E($"{wins}승 {draws}무 {n - wins - draws}패")).Append("</b><span class='rh-gold'>")
                    .Append(E($"승점 {v.RecentPoints} / {3 * n}점")).Append("</span></p>");
                Scores(v.Recent, true);
                double recent = (double)v.RecentPoints / n;
                double diff = Math.Round(recent - v.SeasonPpg, 2, MidpointRounding.AwayFromZero);
                h.Append("<p class='rh-line'><small>경기당 승점</small><b>최근 ").Append(N(recent)).Append("</b><small>시즌 ").Append(N(v.SeasonPpg))
                    .Append("</small><span class='rh-").Append(diff == 0 ? "d" : diff > 0 ? "w" : "l").Append("'>차이 ")
                    .Append(diff.ToString("+0.00;-0.00;0.00", CultureInfo.InvariantCulture)).Append("</span></p>")
                    .Append(P("리그 · 오른쪽이 최신", "rd-note"));
            }
            h.Append("</div>");

            // 선수단 확인
            RdOpen(h, RdText("선수단 확인", "Squad check"));
            if (!v.HasSquad) h.Append(P("이 결산에 선수단 명단이 없어요.", "rd-note"));
            else
            {
                if (v.SharedNames.Length == 0) h.Append(P("같은 성으로 표시되는 선수가 없어요.", "rd-note"));
                else { h.Append("<p class='rh-line'><b class='rh-gold'>같은 성 주의</b></p>"); foreach (var g in v.SharedNames) h.Append(P(g, "rh-line")); }
                h.Append("<p class='rh-line'><b>6개월 안에 계약 만료</b>");
                if (v.Contracts is int count) h.Append("<b class='").Append(count > 0 ? "rh-gold " : "").Append("rh-num'>").Append(count).Append("명</b>");
                h.Append("</p>");
                if (v.Contracts.HasValue && v.UnknownContracts > 0) h.Append(P($"만료일 미확인 {v.UnknownContracts}명은 집계에서 제외했어요.", "rd-note"));
                else if (!v.Contracts.HasValue) h.Append(P(v.ContractReason, "rd-note"));
                h.Append(P("팀 최다 출전 시간의 30% 이상 · 임대 영입 제외", "rd-note"));
            }
            h.Append("</div>");

            // 이달 평점과 수상
            RdOpen(h, RdText("이달 평점과 수상", "Month rating and awards"));
            if (_doc.Data?.Date is DateTime today)
            {
                string when = today.Month + "월";
                h.Append("<p class='rh-line'><b class='rh-gold'>").Append(E(when + " 평점 1위")).Append("</b></p>").Append(P(v.Rating, "rh-line"))
                    .Append("<p class='rh-line'><b class='rh-gold'>").Append(E(when + (v.SupplementaryAward ? " 수상 · 추가 기록" : " FM 수상"))).Append("</b></p>")
                    .Append(P(v.Award, "rh-line"));
            }
            else h.Append(P("날짜가 없어 이달 평점과 FM 수상을 확인할 수 없어요.", "rd-note"));
            h.Append("</div></div>");
        }

        private Table RdLeaderTable()
        {
            var blocks = RdBlocks("lineup").ToList();
            int at = blocks.FindIndex(b => b is Subheading s && s.Key == ReportBuilder.LeadersKey);
            return at >= 0 && at + 1 < blocks.Count && blocks[at + 1] is Table t && t.Headers.Length >= 4 && t.Rows.Count > 0 ? t : null;
        }

        // rt-one-v1 (C#): FM's own season numbers, 1–5 per record, a tie shares the rank. Same groups as the web page.
        private void RdLeaders(StringBuilder h)
        {
            var t = RdLeaderTable();
            if (t == null) return;
            h.Append("<div class='rd-intro'><strong>").Append(RdText("시즌 기록 왕", "Season leaders")).Append("</strong><span>")
                .Append(RdText("FM 시즌 기록 · 1–5위", "FM season stats · top 5")).Append("</span></div><div class='rd-grid'>");
            foreach (var g in t.Rows.Select((r, i) => (Row: r, Index: i)).GroupBy(x => RdAt(x.Row, 0)))
            {
                RdOpen(h, g.Key);
                foreach (var x in g)
                    h.Append("<div class='rd-pair'><span>").Append(E(RdAt(x.Row, 1))).Append(RdText("위 ", ". ")).Append(E(RdAt(x.Row, 2)))
                        .Append("</span><b>").Append(E(RdAt(x.Row, 3))).Append("</b></div>");
                h.Append("</div>");
            }
            h.Append("</div>");
        }

        private void RdCompare(StringBuilder h)
        {
            var fields = RdPitches();
            var fm = fields.FirstOrDefault(p => RdCaption(p, "FM", "풋볼 매니저") && !RdCaption(p, "야고비", "Yagobi"));
            var yg = fields.FirstOrDefault(p => p != fm && RdCaption(p, "야고비", "Yagobi"));
            // An unrelated 'most used XI' is not either selection.
            h.Append("<div class='rd-intro'><strong>").Append(RdText("FM vs 야고비", "FM vs Yagobi")).Append("</strong><span>")
                .Append(fm != null && yg != null ? RdText("금색은 다른 선발", "Changes in gold") : "")
                .Append("</span></div><div class='rd-grid'>");
            if (fm != null) RdField(h, fm, yg);
            else { RdOpen(h, RdText("FM 평점 XI", "FM ratings XI")); h.Append(RdMissing).Append("</div>"); }
            if (yg != null) RdField(h, yg, fm);
            else { RdOpen(h, RdText("야고비 선정 XI", "Yagobi XI")); h.Append(RdMissing).Append("</div>"); }
            h.Append("</div>");
            if (fm == null || yg == null) return;
            var left = fm.Lines.SelectMany(r => r).Select(s => s.Name).Where(s => !string.IsNullOrEmpty(s) && s != "-").ToList();
            var right = yg.Lines.SelectMany(r => r).Select(s => s.Name).Where(s => !string.IsNullOrEmpty(s) && s != "-").ToList();
            h.Append("<div class='rd-grid'>");
            foreach (var diff in new[] { left.Except(right), right.Except(left) })
            {
                var names = diff.ToList();
                h.Append("<div class='rd-pair'><span>").Append(RdText("한쪽에만 선발", "Only in this XI"))
                    .Append("</span><b>").Append(names.Count > 0 ? E(string.Join(" · ", names)) : "–").Append("</b></div>");
            }
            h.Append("</div>");
        }

        private static int RdColumn(Table t, params string[] labels) =>
            Array.FindIndex(t.Headers, s => labels.Any(x => string.Equals(x, (s ?? "").Trim(), StringComparison.OrdinalIgnoreCase)));
        private static string RdAt(string[] row, int at) => at < 0 || at >= row.Length ? "" : row[at] ?? "";
        private static int RdNumber(string value)
        {
            value = (value ?? "").Trim().Replace(",", "").TrimEnd('분', '세', '\'', '′');
            return int.TryParse(value, NumberStyles.Integer, CultureInfo.InvariantCulture, out int n) && n >= 0 ? n : -1;
        }
        private static bool RdHidden(string name) =>
            new[] { "CA", "PA", "CA/PA", "현재 능력", "잠재 능력", "현재 능력치", "잠재 능력치", "Current ability", "Potential ability" }
                .Any(v => string.Equals(v.Replace(" ", ""), (name ?? "").Trim().Replace(" ", ""), StringComparison.OrdinalIgnoreCase));

        // Slice by original row index. Keep original zone, artwork, numeric and group metadata aligned.
        private void RdTable(StringBuilder h, Table t, IEnumerable<int> ids, bool ledger = false)
        {
            var shown = Enumerable.Range(0, t.Headers.Length).Where(i => !RdHidden(t.Headers[i])).ToList();
            if (shown.Count == 0) { h.Append(RdMissing); return; }
            var minutes = RdColumn(t, "출전 시간", "출전시간", "시간(분)", "출전 시간(분)", "분", "Minutes", "Mins", "Min");
            var rating = RdColumn(t, "평점", "평균 평점", "Rating", "Av Rat", "Avg rating");
            var age = RdColumn(t, "나이", "연령", "Age");
            double max = minutes < 0 ? 0 : t.Rows.Select(row => RdNumber(RdAt(row, minutes))).DefaultIfEmpty(0).Max();
            var indices = ids.ToList();
            string variant = ledger ? (indices.Count <= 12 && shown.Count <= 7 ? " rd-ledger rd-cards" : " rd-ledger rd-dense") : "";
            h.Append("<div class='rd-scroll").Append(variant).Append("' tabindex='0'>");
            h.Append("<table><thead><tr>");
            foreach (int c in shown)
                h.Append(IsNumeric(t, c) ? "<th class='rd-n' scope='col'>" : "<th scope='col'>").Append(E(t.Headers[c])).Append("</th>");
            h.Append("</tr></thead><tbody>");
            foreach (int idx in indices)
            {
                var row = t.Rows[idx];
                bool group = t.GroupRows.Contains(idx);
                var cls = (t.RowZones.TryGetValue(idx, out var zone) ? "rd-zone-" + zone : "")
                    + (idx == t.HighlightRow ? " rd-mine" : "") + (group ? " rd-group" : "");
                h.Append("<tr class='").Append(E(cls.Trim())).Append("'>");
                foreach (int c in shown)
                {
                    var value = RdAt(row, c);
                    h.Append(IsNumeric(t, c) || c == rating || c == minutes || c == age ? "<td class='rd-n'" : "<td");
                    if (ledger) h.Append(" data-head='").Append(E(t.Headers[c])).Append("'");
                    h.Append(">");
                    if (t.Artwork.TryGetValue((idx, c), out var art)) Art(h, art, "rd-thumb");
                    if (!group && c == minutes && max > 0 && RdNumber(value) > 0)
                        h.Append("<i class='rd-bar'><i style='width:").Append(F(RdNumber(value) * 100.0 / max)).Append("%'></i></i>");
                    if (!group && c == rating && double.TryParse(value.Replace(',', '.'), NumberStyles.Float,
                        CultureInfo.InvariantCulture, out var r) && r >= 7 && r <= 10)
                        h.Append("<b class='rd-rating'>").Append(E(value)).Append("</b>");
                    else if (c == age && RdNumber(value) > 0 && RdNumber(value) <= 21)
                        h.Append("<b class='rd-young'>").Append(E(value)).Append("</b>");
                    else h.Append(E(value));
                    h.Append("</td>");
                }
                h.Append("</tr>");
            }
            h.Append("</tbody></table></div>");
        }

        private void RdSectionTables(StringBuilder h, string id, bool ledger)
        {
            var tables = RdBlocks(id).OfType<Table>().Where(t => t.Rows.Count > 0).ToList();
            var blocks = RdBlocks(id).ToList();
            var facts = blocks.OfType<Facts>().FirstOrDefault(f => f.Items.Count > 0);
            if (facts != null) Block(h, facts);
            if (tables.Count == 0)
            {
                if (!ledger && RdAll<PlayerCards>().FirstOrDefault(c => c.Cards.Count > 0) is { } players)
                {
                    RdOpen(h, RdText("선수단 기록", "Squad statistics"));
                    h.Append("<div class='rd-scroll'><table><thead><tr><th>").Append(RdText("선수", "Player")).Append("</th>");
                    foreach (string label in new[] { players.AppsLabel, players.GoalsLabel, players.AssistsLabel, RdText("평점", "Rating") })
                        h.Append("<th class='rd-n'>").Append(E(label)).Append("</th>");
                    h.Append("</tr></thead><tbody>");
                    foreach (var p in players.Cards)
                    {
                        h.Append("<tr><td>");
                        Art(h, p.Portrait, "rd-thumb");
                        h.Append(E(p.Name)).Append("</td><td class='rd-n'>").Append(E(p.Apps)).Append("</td><td class='rd-n'>")
                            .Append(E(Convert.ToString(p.Goals, CultureInfo.InvariantCulture))).Append("</td><td class='rd-n'>")
                            .Append(E(Convert.ToString(p.Assists, CultureInfo.InvariantCulture))).Append("</td><td class='rd-n'>")
                            .Append(E(p.Rating)).Append("</td></tr>");
                    }
                    h.Append("</tbody></table></div></div>");
                }
                else
                {
                    var rest = blocks.Where(b => b != facts && (b is Facts || b is Leaderboard || b is Note || b is Paragraph)).ToList();
                    if (rest.Count == 0) h.Append(RdMissing); else foreach (var b in rest) Block(h, b);
                }
                return;
            }
            h.Append(tables.Count == 1 ? "<div class='rd-stack'>" : "<div class='rd-grid'>");
            foreach (var table in tables)
            {
                var title = blocks.TakeWhile(b => b != table).OfType<Subheading>().LastOrDefault()?.Text;
                RdOpen(h, title ?? (ledger ? RdText("이적 장부", "Transfer ledger") : RdText("선수단 기록", "Squad records")));
                var indices = Enumerable.Range(0, table.Rows.Count).ToList();
                if (ledger)
                {
                    int kind = RdColumn(table, "이적 유형", "이적 형태", "구분", "유형", "방식", "Type", "Transfer type");
                    var seen = new HashSet<string>(StringComparer.Ordinal);
                    indices = indices.Where(i => table.GroupRows.Contains(i) || seen.Add(string.Join("\u001f", table.Rows[i]))).ToList();
                    bool IsReturn(string cell) => (cell ?? "").Replace(" ", "").ToLowerInvariant() is
                        "임대복귀" or "임대종료" or "임대끝·돌아감" or "임대종료복귀" or "endofloan" or "loanreturn";
                    var returns = indices.Where(i => !table.GroupRows.Contains(i) &&
                        (kind >= 0 ? IsReturn(RdAt(table.Rows[i], kind)) : table.Rows[i].Any(IsReturn))).ToList();
                    indices = indices.Except(returns).ToList();
                    if (indices.Count > 0) RdTable(h, table, indices, true);
                    if (returns.Count > 0)
                    {
                        h.Append("<details><summary>").Append(RdText("임대 복귀", "Loan returns")).Append(" · ").Append(returns.Count).Append("</summary>");
                        RdTable(h, table, returns, true);
                        h.Append("</details>");
                    }
                    RdFeePlot(h, table, indices);
                }
                else
                {
                    RdSplitTable(h, table, indices);
                    RdAgeAndPosition(h, table);
                }
                h.Append("</div>");
            }
            h.Append("</div>");
        }

        private void RdSplitTable(StringBuilder h, Table table, List<int> indices)
        {
            // Move the break only for ungrouped lists. Each half can scroll when a localized table is wide.
            if (indices.Count < 15 || indices.Any(i => table.GroupRows.Contains(i)))
            {
                RdTable(h, table, indices);
                return;
            }
            int mid = (indices.Count + 1) / 2;
            h.Append("<div class='rd-halves'>");
            RdTable(h, table, indices.Take(mid));
            RdTable(h, table, indices.Skip(mid));
            h.Append("</div>");
        }

        private void RdAgeAndPosition(StringBuilder h, Table t)
        {
            var age = RdColumn(t, "나이", "연령", "Age");
            var pos = RdColumn(t, "포지션", "위치", "포지션명", "Position", "Pos");
            var rows = t.Rows.Where((r, i) => !t.GroupRows.Contains(i)).ToList();
            var ages = rows.Select(r => RdNumber(RdAt(r, age))).Where(v => v > 0 && v < 100).ToList();
            if (ages.Count > 0)
            {
                h.Append("<div class='rd-bands'>");
                foreach (var pair in new[] { ("≤21", ages.Count(a => a <= 21)), ("22–25", ages.Count(a => a >= 22 && a <= 25)),
                    ("26–29", ages.Count(a => a >= 26 && a <= 29)), ("30+", ages.Count(a => a >= 30)) })
                    h.Append("<span>").Append(pair.Item1).Append(" <b>").Append(pair.Item2)
                        .Append("</b><i class='rd-bar'><i style='width:").Append(F(100.0 * pair.Item2 / ages.Count)).Append("%'></i></i></span>");
                h.Append("</div>");
            }
            if (pos < 0) return;
            h.Append("<div class='rd-heat'>");
            foreach (var group in rows.Select(r => RdAt(r, pos).Trim()).Where(s => s != "" && s != "-").GroupBy(s => s).OrderByDescending(g => g.Count()))
                h.Append("<span class='rd-level-").Append(Math.Min(3, group.Count())).Append("'>").Append(E(group.Key))
                    .Append(" <b>").Append(group.Count()).Append("</b></span>");
            h.Append("</div>");
            // Position subtotals are computed from this single table, never merged across scopes.
            int minutes = RdColumn(t, "출전 시간", "출전시간", "시간(분)", "출전 시간(분)", "분", "Minutes", "Mins");
            if (minutes < 0 || !rows.Any(r => RdNumber(RdAt(r, minutes)) > 0)) return;
            var groups = rows.Where(r => RdNumber(RdAt(r, minutes)) >= 0 && !string.IsNullOrWhiteSpace(RdAt(r, pos)))
                .GroupBy(r => RdAt(r, pos).Trim())
                .Select(g => (Name: g.Key, Mins: g.Sum(r => (long)RdNumber(RdAt(r, minutes)))))
                .OrderByDescending(g => g.Mins).ToList();
            double total = groups.Sum(g => (double)g.Mins);
            if (total <= 0) return;
            h.Append("<details><summary>").Append(RdText("포지션별 출전 시간", "Minutes per position")).Append("</summary>");
            foreach (var g in groups)
                h.Append("<div class='rd-pair'><b>").Append(E(g.Name)).Append("</b><i class='rd-bar'><i style='width:")
                    .Append(F(g.Mins * 100.0 / total)).Append("%'></i></i><strong>").Append(g.Mins)
                    .Append(" · ").Append(F(g.Mins * 100.0 / total)).Append("%</strong></div>");
            h.Append("</details>");
        }

        // Only compare points from the same row, in the same unit. Never guess a fee from an ID.
        private void RdFeePlot(StringBuilder h, Table t, List<int> indices)
        {
            int amount = RdColumn(t, "이적료", "Fee", "Transfer fee");
            int score = RdColumn(t, "평점", "평균 평점", "Rating", "Avg rating");
            if (amount < 0 || score < 0) return;
            var points = new List<(double Fee, double Score, string Label)>();
            string unit = null;
            foreach (int i in indices.Where(i => !t.GroupRows.Contains(i)))
            {
                var amt = RdAt(t.Rows[i], amount).Trim();
                var match = System.Text.RegularExpressions.Regex.Match(amt, @"^([£$€₩]?)(\d+(?:\.\d+)?)\s*([KkMmBb]?)$");
                if (!match.Success || !double.TryParse(match.Groups[2].Value, NumberStyles.Float, CultureInfo.InvariantCulture, out double fee)
                    || !double.TryParse(RdAt(t.Rows[i], score).Replace(',', '.'), NumberStyles.Float, CultureInfo.InvariantCulture, out double rating)
                    || !(rating > 0 && rating <= 10) || fee > 1e15) continue;
                string currency = match.Groups[1].Value;
                if (unit != null && unit != currency) return;
                unit = currency;
                fee *= match.Groups[3].Value.ToUpperInvariant() switch { "K" => 1e3, "M" => 1e6, "B" => 1e9, _ => 1 };
                points.Add((fee, rating, amt + " · " + RdAt(t.Rows[i], score)));
            }
            if (points.Count < 2) return;
            double max = Math.Max(1, points.Max(p => p.Fee));
            h.Append("<div class='rd-plot'><span>").Append(RdText("평점 ↑  ·  이적료 →", "Rating ↑  ·  Fee →"))
                .Append("</span><svg viewBox='0 0 300 108' role='img' aria-label='").Append(RdText("이적료와 평점", "Fee and rating"))
                .Append("'><path d='M8 6V101H294' stroke='currentColor' fill='none'/>");
            foreach (var p in points)
                h.Append("<circle cx='").Append(F(10 + p.Fee / max * 280)).Append("' cy='")
                    .Append(F(100 - p.Score * 9)).Append("' r='4' fill='var(--rd-gold)'><title>").Append(E(p.Label)).Append("</title></circle>");
            h.Append("</svg></div>");
        }

        private void RdSquad(StringBuilder h) => RdSectionTables(h, "players", false);
        private void RdMarket(StringBuilder h) => RdSectionTables(h, "transfers", true);

        private void RdLeague(StringBuilder h)
        {
            var leagueBlocks = RdBlocks("now").Concat(RdBlocks("league")).ToList();
            var table = Groups(leagueBlocks).Where(g => g.FirstOrDefault() is Subheading { Key: "now.table" })
                .SelectMany(g => g).OfType<Table>().OrderByDescending(t => t.Rows.Count).FirstOrDefault()
                ?? leagueBlocks.OfType<Table>().Where(t => t.RowZones.Any()).OrderByDescending(t => t.Rows.Count).FirstOrDefault()
                ?? leagueBlocks.OfType<Table>().FirstOrDefault(t => RdColumn(t, "승점", "Pts", "Points") >= 0 &&
                    RdColumn(t, "팀", "구단", "팀명", "Club", "Team") >= 0);
            if (table != null && table.Rows.Count > 0)
            {
                RdOpen(h, RdText("리그 순위표", "League standings"));
                RdSplitTable(h, table, Enumerable.Range(0, table.Rows.Count).ToList());
                h.Append("</div>");
            }
            h.Append("<div class='rd-grid'>");
            foreach (var c in RdAll<CompetitionCard>())
            {
                RdOpen(h, c.Name);
                h.Append("<div class='rd-pair'>");
                TrophyArt(h, _art.Trophy(c.Name), "rd-cup");
                h.Append("<strong>").Append(E(c.Outcome)).Append("</strong></div>");
                Block(h, c.Facts);
                h.Append("</div>");
            }
            foreach (var g in Groups(leagueBlocks).Where(g => g.FirstOrDefault() is Subheading { Key: "chart.monthly" or "now.sides" or "now.form" }))
            {
                RdOpen(h, ((Subheading)g[0]).Text);
                foreach (var b in g.Skip(1).Where(b => b != table && (b is Table || b is Facts || b is Note)))
                {
                    if (b is Table monthly) RdTable(h, monthly, Enumerable.Range(0, monthly.Rows.Count));
                    else Block(h, b);
                }
                h.Append("</div>");
            }
            h.Append("</div>");
            if (RdAll<SeasonChart>().FirstOrDefault(c => c.Rounds.Count > 0) is { } chart) Block(h, chart);
            else if (table == null && !RdAll<CompetitionCard>().Any()) h.Append(RdMissing);
        }

        private void RdAwards(StringBuilder h)
        {
            var content = new StringBuilder();
            foreach (var shelf in RdAll<TrophyShelf>().Where(s => s.Competitions.Count > 0))
            {
                RdOpen(content, shelf.Title);
                foreach (var trophy in shelf.Competitions)
                {
                    content.Append("<div class='rd-pair'>");
                    var picture = _art.Trophy(trophy);
                    if (picture?.Bytes != null) TrophyArt(content, picture, "rd-cup");
                    else content.Append("<b class='rd-monogram'>").Append(E(RdInitials(trophy))).Append("</b>");
                    content.Append("<b>").Append(E(shelf.Caption(trophy))).Append("</b><strong class='rd-plate'>")
                        .Append(E(_doc.Season)).Append(" · ").Append(E(_doc.Club)).Append("</strong></div>");
                }
                content.Append("</div>");
            }
            foreach (var stamps in RdAll<Keywords>().Where(k => k.Style == "stamp")) Block(content, stamps);
            foreach (var group in Groups(RdBlocks("awards")))
            {
                var body = group.Where(b => b is SeasonMvp || b is Table || b is Facts || b is PlayerHonours || b is Note || b is Paragraph || b is Bullets).ToList();
                if (body.Count == 0) continue;
                RdOpen(content, (group[0] as Subheading)?.Text ?? RdText("시즌 기록", "Season records"));
                foreach (var b in body)
                {
                    if (b is Table t) RdTable(content, t, Enumerable.Range(0, t.Rows.Count));
                    else Block(content, b);
                }
                content.Append("</div>");
            }
            if (RdAll<Leaderboard>().FirstOrDefault() is { } leaders) Block(content, leaders);
            if (content.Length == 0) h.Append(RdMissing);
            else h.Append("<div class='rd-grid'>").Append(content).Append("</div>");
        }

        private const string ReviewStyles = @"
/* recap-dual-v3 | Saved reports stay scriptless; CSS radios are keyboard operable. */
#ygr3, #ygr3 * { box-sizing:border-box }
#ygr3 .rd-radio { position:absolute; margin:0; width:1px; height:1px; clip-path:inset(50%); overflow:hidden }
#ygr3 .rd-skin {
 --base:#081321; --panel:#102135; --soft:#172c43; --ink:#f0f5fa; --muted:#b3c2d5;
 --rd-gold:#ffcf79; --gold:var(--rd-gold); --gain:#6bdeaf; --cost:#ff9590; --line:#2e435a;
 --rib:#172a40; --tint:#20374f; --rd-br:12px; --rd-gap:14px; --rd-py:6px;
 display:grid; gap:var(--rd-gap); color:var(--ink); background:var(--base);
 margin:auto; max-width:1660px; padding:clamp(12px,1.5vw,24px); font:14px/1.45 system-ui,'Malgun Gothic',sans-serif;
 font-variant-numeric:tabular-nums; overflow-wrap:anywhere; color-scheme:dark
}
#rd-data:checked ~ .rd-skin {
 --base:#101215; --panel:#191c20; --soft:#1e2125; --ink:#e9edf1; --muted:#b5bcc7;
 --rd-gold:#f3cb6b; --line:#343a41; --rib:#272b31; --tint:#30353b; --rd-br:3px;
 --rd-gap:10px; --rd-py:2px
}
#ygr3 .rd-skin * { min-width:0 }
#ygr3 .rd-head, #ygr3 .rd-options, #ygr3 .rd-pair, #ygr3 .rd-tabs, #ygr3 .rd-heat, #ygr3 .rd-intro {
 display:flex; gap:12px; flex-wrap:wrap; align-items:center
}
#ygr3 .rd-head { color:var(--ink); font-size:14px; padding:4px 0 }
#ygr3 .rd-head strong { font-size:21px }
#ygr3 .rd-head span:not(.art),#ygr3 .rd-pair span,#ygr3 .rd-intro span { color:var(--muted) }
#ygr3 .rd-options { margin-left:auto; padding:2px; gap:0; color:var(--muted); background:var(--panel); border:1px solid var(--line); border-radius:4px }
#ygr3 label,#ygr3 .rd-head a,.rd-back { display:inline-flex; align-items:center; justify-content:center; padding:6px 14px; color:inherit;
 font-size:14px; font-weight:700; cursor:pointer; border-radius:3px; text-decoration:none }
#ygr3 .rd-head a { color:var(--rd-gold); border:1px solid var(--line) }
#ygr3 label:hover, #ygr3 .rd-head a:hover { background:var(--tint) }
#ygr3 .rd-tabs { gap:0; border-bottom:1px solid var(--line); color:var(--muted); background:var(--panel); border-radius:var(--rd-br) }
#ygr3 .rd-tabs label { flex:1 1 120px; padding:9px 6px; border-bottom:2px solid transparent; gap:9px }
#ygr3 small, #ygr3 .rd-note, #ygr3 .note, #ygr3 .rd-notice { color:var(--muted); font-size:13px }
#ygr3 .rd-note,#ygr3 .rd-notice { margin:0; padding:8px 12px }
#ygr3 .rd-tabs small { color:inherit; font:700 13px Consolas,monospace }
#rd-gfx:checked ~ .rd-skin label[for=rd-gfx], #rd-data:checked ~ .rd-skin label[for=rd-data] { background:var(--rd-gold); color:#141415 }
#ygr3 .rd-page { display:none; gap:var(--rd-gap); grid-template-columns:minmax(0,1fr); margin:0 }
#ygr3 .rd-grid, #ygr3 .rd-halves, #ygr3 .rd-stack, #ygr3 .rd-bands, #ygr3 .rd-metrics { display:grid; gap:var(--rd-gap); align-content:start }
#ygr3 .rd-grid, #ygr3 .rd-halves { grid-template-columns:repeat(2,minmax(0,1fr)) }
#ygr3 .rd-grid > :only-child, #ygr3 .rd-grid > .leaders { grid-column:1/-1 }
#ygr3 .rd-intro { justify-content:space-between; padding:13px 16px; color:var(--ink); background:var(--panel); border:1px solid var(--line); border-radius:var(--rd-br) }
#ygr3 .rd-intro strong { font-size:21px }
#rd-gfx:checked ~ .rd-skin .rd-intro { background:linear-gradient(108deg,#1c384e,#101e35); padding:22px; border-left:4px solid var(--rd-gold) }
#rd-gfx:checked ~ .rd-skin .rd-intro strong { font-size:clamp(22px,2.2vw,36px) }
#ygr3 .rd-metrics { grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr)) }
#ygr3 .rd-metrics > div, #ygr3 .rd-box, #ygr3 .rd-empty, #ygr3 .season-mvp, #ygr3 .pane {
 background:var(--panel); color:var(--ink); border:1px solid var(--line); border-radius:var(--rd-br); box-shadow:none; margin:0
}
#ygr3 .rd-metrics > div { padding:12px 16px; display:grid; gap:3px; color:var(--muted) }
#ygr3 .rd-metrics b { font-size:21px; color:var(--ink); text-align:right }
#rd-gfx:checked ~ .rd-skin .rd-metrics b { font-size:clamp(23px,2.3vw,40px); text-align:left }
#ygr3 .rd-metrics > div:first-child b,#ygr3 .rd-plate,#ygr3 .rd-young { color:var(--rd-gold) }
#ygr3 .rd-box { overflow:hidden }
#rd-gfx:checked ~ .rd-skin .rd-dataonly { display:none }
#ygr3 .rd-dataonly { margin-top:10px }
#ygr3 .rd-box > h3 { color:var(--ink); background:var(--rib); margin:0; padding:7px 12px; border-bottom:1px solid var(--line); font-size:14px }
#rd-gfx:checked ~ .rd-skin .rd-box > h3 { padding:13px 16px; font-size:17px; border-left:4px solid var(--rd-gold) }
#ygr3.interim .rd-box:has(> h3:only-child),
#ygr3.interim .rd-box:has(> h3 + .rd-note:last-child),
#ygr3.interim .rd-grid:empty,#ygr3.interim .rd-stack:empty { display:none }
#ygr3.interim .rd-grid > :only-child { grid-column:1/-1 }
#ygr3 .rd-empty { padding:24px; text-align:center; color:var(--muted) }
#ygr3 .rd-pair { padding:8px 12px; background:var(--panel); border-bottom:1px solid var(--line) }
#ygr3 .rd-pair b { flex:1 }
#ygr3 .rd-pair strong { margin-left:auto }
#ygr3 .rd-crest, #ygr3 .rd-monogram, #ygr3 .rd-face, #ygr3 .rd-cup, #ygr3 .rd-thumb { display:inline-flex; align-items:center; justify-content:center; flex:none; background-image:var(--picture,none); background-size:contain; background-repeat:no-repeat; background-position:center; width:38px; height:38px; vertical-align:middle }
#ygr3 .rd-monogram { background:var(--tint); color:var(--rd-gold); border-radius:50% }
#ygr3 .rd-thumb { border-radius:50%; width:19px; height:19px; margin-right:6px }
#ygr3 .rd-face { border-radius:50%; background-color:var(--tint) }
#ygr3 .rd-box .rd-cup { width:55px; height:55px }
#ygr3 .rd-field { display:grid; align-content:space-around; gap:6px; min-height:365px; padding:10px; margin:12px;
 background:#172a27; color:var(--ink); border:1px solid #47655e; position:relative }
#rd-gfx:checked ~ .rd-skin .rd-field { background:repeating-linear-gradient(0deg,#104447 0 40px,#12494d 40px 80px) }
#ygr3 .rd-field::before,#ygr3 .rd-field::after { content:''; position:absolute; inset:50% 0 auto; border-top:1px solid #526f68 }
#ygr3 .rd-field::after { width:96px; height:96px; margin:-48px; left:50%; border:1px solid #526f68; border-radius:50% }
#ygr3 .rd-line { display:flex; align-items:center; justify-content:space-evenly; z-index:1; gap:4px }
#ygr3 .rd-man { display:grid; justify-items:center; width:min(120px,100%); flex:0 1 120px; padding:3px 4px; border:1px solid #49635f; background:#142127; border-radius:4px; color:#eff3f6; font-size:13px; text-align:center }
#ygr3 .rd-diff { border-color:var(--rd-gold); background:#423727; color:var(--rd-gold) }
#ygr3 .rd-man .kit-shirt { width:36px; height:36px }
#rd-data:checked ~ .rd-skin .rd-man :is(.kit-shirt,.rd-face) { width:21px; height:21px }
#ygr3 .rd-stat { display:grid; grid-template-columns:1fr 1fr 38px 38px; align-items:center; padding:var(--rd-py) 12px; gap:5px; border-bottom:1px solid var(--line) }
#ygr3 .rd-stat > i, #ygr3 .rd-bar { display:inline-flex; height:5px; background:var(--line) }
#ygr3 .rd-bar { width:clamp(22px,4vw,80px); margin-right:6px; vertical-align:middle }
#ygr3 .rd-stat i i,#ygr3 .rd-bar i { display:block; background:var(--rd-gold) }
#ygr3 .rd-stat i i + i { background:#9aadc0 }
#ygr3 .rd-stat b { text-align:right; color:var(--rd-gold) }
#ygr3 .rd-stat b + b { color:#b0bfd5 }
#ygr3 .rd-scroll { overflow:auto; scrollbar-width:thin; max-width:100% }
#ygr3 .rd-ledger { max-height:58vh }
#ygr3 table { width:100%; border-collapse:collapse; font-size:13px; line-height:16px; color:var(--ink) }
#ygr3 th,#ygr3 td { border:0; border-bottom:1px solid var(--line); padding:var(--rd-py) 8px; text-align:left; color:inherit; background:transparent; white-space:nowrap }
#ygr3 th { position:sticky; top:0; background:var(--soft); color:var(--muted); font-weight:400; padding-block:5px; z-index:1 }
#ygr3 tr:nth-child(even) { background:var(--soft) }
#ygr3 .rd-n { font-variant-numeric:tabular-nums; text-align:right }
#ygr3 td.rd-n { font-family:Consolas,'Malgun Gothic',monospace; font-size:14px }
#ygr3 .rd-rating { color:#91e4ad; background:#224131; border-radius:3px; padding:0 5px }
#ygr3 tr:is(.rd-zone-up,.rd-zone-champion,.rd-zone-promo) { background:#1d382d }
#ygr3 tr.rd-zone-playoff { background:#1c2c26 }
#ygr3 tr:is(.rd-zone-down,.rd-zone-relegation) { background:#39262a }
#ygr3 tr.rd-mine, #ygr3 tr.rd-group { color:var(--rd-gold); background:#393223; font-weight:700 }
#ygr3 .rd-bands { grid-template-columns:repeat(auto-fit,minmax(110px,1fr)); padding:12px }
#ygr3 .rd-bands span { display:grid; grid-template-columns:1fr auto; gap:6px }
#ygr3 .rd-bands i { width:100%; grid-column:1/-1 }
#ygr3 .rd-heat { padding:10px; gap:5px }
#ygr3 .rd-heat span { padding:6px 10px; background:var(--soft); border-radius:3px }
#ygr3 .rd-heat .rd-level-2 { background:var(--tint) }
#ygr3 .rd-heat .rd-level-3 { background:var(--rd-gold); color:#131920 }
#ygr3 summary { padding:6px 10px; color:var(--muted); cursor:pointer }
#ygr3 .rd-plot { color:var(--muted); padding:10px 12px; font-size:13px }
#ygr3 .rd-plot svg { width:min(100%,390px); display:block; margin:auto }
#ygr3 .chart-plot { margin:0; padding:12px; font-size:14px }
#ygr3 .chart-svg { width:100%; height:auto }
#ygr3 .chart-svg .grid { stroke:var(--line) }
#ygr3 .chart-svg .axis { fill:var(--muted); font-size:15px }
#ygr3 .chart-svg :is(.position-line,.points-line) { stroke:var(--rd-gold); fill:none; stroke-width:3 }
#ygr3 .facts { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr)); padding:6px 12px; margin:0; gap:4px 14px }
#ygr3 .facts>div { display:flex; justify-content:space-between; padding:var(--rd-py) 0; border-bottom:1px solid var(--line); gap:8px; font-size:14px }
#ygr3 .facts dd { margin:0; text-align:right; color:var(--ink); font-weight:700 }
#ygr3 .facts dt { color:var(--muted) }
#ygr3 .season-mvp { display:flex; align-items:center; padding:12px; gap:12px }
#ygr3 .mvp-portrait { width:100px; height:110px; flex:none }
#rd-data:checked ~ .rd-skin :is(.mvp-portrait,.rd-cup,.honour-face) { height:30px; width:30px; border-radius:50% }
#ygr3 .mvp-copy { flex:1 }
#ygr3 .mvp-copy :is(h3,p) { margin:4px 0 }
#ygr3 .mvp-label { display:inline-block; background:var(--rd-gold) !important; color:#15191c !important; font-size:13px; padding:3px 7px; border-radius:3px }
#ygr3 .mvp-selection, #ygr3 .mvp-copy p { font-size:13px }
#ygr3 .rd-grid .rd-box > p { padding:4px 12px }
#ygr3 .rd-stack:empty { display:none }
#ygr3 .rd-stack:empty + .rd-stack, #ygr3 .rd-grid > .rd-stack:has(+ .rd-stack:empty) { grid-column:1/-1 }
#ygr3 .rd-grid:empty, #ygr3 .rd-metrics:empty { display:none }
#ygr3 :focus-visible,.rd-back:focus-visible { outline:2px solid var(--rd-gold,#f3cb6b); outline-offset:1px }
#ygr3 .rd-radio[name=ygr3style]:focus-visible ~ .rd-skin .rd-options, #ygr3 .rd-radio[name=ygr3page]:focus-visible ~ .rd-skin .rd-tabs { outline:2px solid var(--rd-gold); outline-offset:2px }

@media screen and (min-width:1150px) {
 #rd-data:checked ~ .rd-skin .rd-halves { display:table; width:100%; border-collapse:collapse }
 #rd-data:checked ~ .rd-skin .rd-halves > .rd-scroll, #rd-data:checked ~ .rd-skin .rd-halves > .rd-scroll > table { display:contents }
 #rd-data:checked ~ .rd-skin .rd-halves > :last-child thead { display:none }
}
@media screen and (max-width:1040px) {
 #ygr3 .rd-grid, #ygr3 .rd-halves { grid-template-columns:minmax(0,1fr) }
 #ygr3 .rd-tabs { flex-wrap:nowrap; overflow-x:auto; justify-content:flex-start }
 #ygr3 .rd-tabs label { flex:0 0 auto; min-width:105px }
}
@media screen and (max-width:620px) {
 #ygr3 .rd-head { gap:6px }
 #ygr3 .rd-head > strong { font-size:17px }
 #ygr3 .rd-options { margin-left:0 }
 #ygr3 .rd-head > span:not(.art) { flex:1 0 60% }
 #ygr3 .rd-field { margin:4px; padding:5px }
 #ygr3 .rd-man { padding:2px }
 #ygr3 .rd-stat { grid-template-columns:1fr .7fr 24px 24px }
}
@media screen {
 @supports selector(body:has(.route:target)) {
  body:has(#ygr3):not(:has(.route:target)) > :is(.masthead,.rail,main.wrap) { display:none }
  body:has(.route:target) > #ygr3 { display:none }
  body:has(#ygr3):not(:has(.route:target)) { background:#0c121b }
 }
}
@media print { #ygr3, .rd-back { display:none !important } }

#ygr3 .rd-dense td { padding-block:2px }
#rd-gfx:checked ~ .rd-skin .rd-cards table { display:block }
#rd-gfx:checked ~ .rd-skin .rd-cards thead { position:absolute; width:1px; height:1px; clip-path:inset(50%); overflow:hidden }
#rd-gfx:checked ~ .rd-skin .rd-cards tbody { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr)); gap:9px; padding:10px }
#rd-gfx:checked ~ .rd-skin .rd-cards tr { display:grid; align-content:start; border:1px solid var(--line); background:var(--soft); border-radius:8px; padding:6px }
#rd-gfx:checked ~ .rd-skin .rd-cards tr.rd-group { grid-column:1/-1 }
#rd-gfx:checked ~ .rd-skin .rd-cards td { display:flex; text-align:right; align-items:center; gap:6px; white-space:normal; border:none; padding:3px 6px }
#rd-gfx:checked ~ .rd-skin .rd-cards td::before { content:attr(data-head); color:var(--muted); font:13px system-ui; margin-right:auto; text-align:left }
#rd-gfx:checked ~ .rd-skin .rd-cards td:last-child { font-weight:700; color:var(--rd-gold) }
#ygr3 .rd-grid > .rd-box:has(.rd-halves) { grid-column:1/-1 }
#ygr3 .rd-box:has(.rd-halves) { overflow-x:auto }
#rd-data:checked ~ .rd-skin .rd-box:has(.rd-halves) { scrollbar-width:thin }
#rd-data:checked ~ .rd-skin .rd-halves th, #rd-data:checked ~ .rd-skin .rd-halves td { padding-block:1.5px }

#rd-p0:checked ~ .rd-skin .rd-page.rd-0,
#rd-p1:checked ~ .rd-skin .rd-page.rd-1,
#rd-p2:checked ~ .rd-skin .rd-page.rd-2,
#rd-p3:checked ~ .rd-skin .rd-page.rd-3,
#rd-p4:checked ~ .rd-skin .rd-page.rd-4,
#rd-p5:checked ~ .rd-skin .rd-page.rd-5,
#rd-p6:checked ~ .rd-skin .rd-page.rd-6,
#rd-p7:checked ~ .rd-skin .rd-page.rd-7 { display:grid }
#rd-p0:checked ~ .rd-skin .rd-tabs label[for=rd-p0],
#rd-p1:checked ~ .rd-skin .rd-tabs label[for=rd-p1],
#rd-p2:checked ~ .rd-skin .rd-tabs label[for=rd-p2],
#rd-p3:checked ~ .rd-skin .rd-tabs label[for=rd-p3],
#rd-p4:checked ~ .rd-skin .rd-tabs label[for=rd-p4],
#rd-p5:checked ~ .rd-skin .rd-tabs label[for=rd-p5],
#rd-p6:checked ~ .rd-skin .rd-tabs label[for=rd-p6],
#rd-p7:checked ~ .rd-skin .rd-tabs label[for=rd-p7] { color:var(--rd-gold); border-bottom-color:var(--rd-gold) }
#ygr3 .rd-home { display:grid; gap:var(--rd-gap); grid-template-columns:repeat(auto-fill,minmax(min(100%,max(330px,calc((100% - 2 * var(--rd-gap)) / 3))),1fr)); align-items:stretch }
#ygr3 .rd-home .rd-box > p, #ygr3 .rd-home .rd-box > div { margin:0; padding:6px 14px }
#ygr3 .rh-line { display:flex; flex-wrap:wrap; gap:6px 14px; align-items:baseline; color:var(--ink); font-size:14px }
#ygr3 .rh-line > span:last-child:not(:first-child) { margin-left:auto }
#ygr3 .rh-big { display:flex; gap:18px; align-items:baseline }
#ygr3 .rh-big b { font-size:clamp(28px,3vw,44px); color:var(--ink) }
#ygr3 .rh-gold, #ygr3 .rh-big b.rh-gold { color:var(--rd-gold) }
#ygr3 .rh-w { color:#62c98a } #ygr3 .rh-l { color:#ef6b66 } #ygr3 .rh-d { color:var(--muted) }
#ygr3 .rh-rail { display:flex; gap:2px }
#ygr3 .rh-rail i { flex:1; min-height:20px; font:700 11px/20px Consolas,monospace; text-align:center; color:#141415; background:var(--line); border-top:3px solid transparent }
#ygr3 .rh-rail i.aim { border-top-color:var(--ink) }
#ygr3 .rh-rail i.me { background:var(--rd-gold) }
#ygr3 .z-champion { background:#f5c24d !important } #ygr3 .z-europe { background:#5c9efa !important } #ygr3 .z-europe2 { background:#ed66b3 !important }
#ygr3 .z-europe3 { background:#ebdb4d !important } #ygr3 .z-up { background:#54cc85 !important } #ygr3 .z-playoff { background:#b38cfa !important }
#ygr3 .z-down { background:#f26161 !important } #ygr3 .rh-rail i.me { background:var(--rd-gold) !important; outline:2px solid #fff; outline-offset:-2px }
#ygr3 .rh-legend { display:flex; flex-wrap:wrap; gap:4px 12px; color:var(--muted); font-size:13px }
#ygr3 .rh-legend i { display:inline-block; width:10px; height:10px; margin-right:4px }
#ygr3 .rh-legend .aim { color:var(--ink); font-weight:700 }
#ygr3 .rh-sides { display:grid; grid-template-columns:1fr 1fr; gap:14px }
#ygr3 .rh-sides > div { display:grid; gap:4px; align-content:start }
#ygr3 .rh-sides .rh-line, #ygr3 .rh-sides .rh-scores { padding:0 }
#ygr3 .rh-pct { font-size:clamp(24px,2.4vw,34px); color:var(--ink) }
#ygr3 .rh-scores { display:flex; gap:3px }
#ygr3 .rh-scores span { flex:1; padding:3px 2px; text-align:center; font-weight:700; font-size:13px; background:var(--tint); white-space:nowrap }
#ygr3 .rh-meter { display:flex; gap:3px; padding:0 !important }
#ygr3 .rh-meter i { flex:1; height:6px; background:var(--line) }
#ygr3 .rh-meter i.f { background:var(--muted) } #ygr3 .rh-meter.on i.f { background:var(--rd-gold) }
#ygr3 .rh-months { display:grid; grid-template-columns:repeat(auto-fill,minmax(70px,110px)); gap:5px }
#ygr3 .rh-months > div { display:grid; gap:2px; justify-items:center; padding:6px 2px; background:var(--tint); font-size:13px; text-align:center }
#ygr3 .rh-num { font-size:20px; margin-left:auto }
";
        private const string ReviewScript = @"
(function(){
 var root=document.getElementById('ygr3');
 if(!root)return;
 var choices=root.querySelectorAll('input[name=ygr3style]'), key='yagobi.rc.style';
 try {
  var saved=localStorage.getItem(key);
  if(saved==='gfx'||saved==='data')root.querySelector('#rd-'+saved).checked=true;
 }catch(e){}
 Array.prototype.forEach.call(choices,function(el){
  el.addEventListener('change',function(){
   if(el.checked)try{localStorage.setItem(key,el.value)}catch(e){}
  });
 });
 // Keep report shortcuts from firing when a radio group owns the arrow keys.
 root.addEventListener('keydown',function(e){
  if(e.target.type==='radio'&&/^Arrow/.test(e.key))e.stopPropagation();
 });
 root.addEventListener('change',function(e){
  if(e.target.name!=='ygr3page')return;
  var tag=root.querySelector('label[for='+e.target.id+']');
  if(tag)tag.scrollIntoView({block:'nearest',inline:'nearest'});
 });
})();
";
    }
}
