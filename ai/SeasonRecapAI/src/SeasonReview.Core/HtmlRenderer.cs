using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Net;
using System.Text;

namespace SeasonReview
{
    /// <summary>Self-contained season review with linked pages and embedded artwork.</summary>
    internal sealed partial class HtmlRenderer
    {
        private readonly ReportDocument _doc;
        private readonly ReportArtwork _art;
        private readonly Dictionary<ArtworkImage, int> _pictures = new();
        private readonly bool _interactive;
        /// <summary>recap-join-v1: the sections that are pages of their own; joined ones are drawn inside their page.</summary>
        private readonly List<ReportSection> _pages;

        private HtmlRenderer(ReportDocument doc, bool interactive)
        {
            _doc = doc;
            _pages = doc.Pages;
            _art = doc.Artwork ?? new ReportArtwork();
            _interactive = interactive;
            if (interactive)
            {
                try { _aiPrompt = AiEdition.Prompt(doc, null); }
                catch (Exception) { _aiPrompt = null; }
            }
        }

        private readonly string _aiPrompt;

        /// <summary>
        /// The report as one self-contained page. Saved reports have no script; the page the panel
        /// opens in the browser (<paramref name="interactive"/>) adds a small one for arrow keys,
        /// counting numbers, achievement filters and a back-to-top button.
        /// </summary>
        public static string Render(ReportDocument doc, bool interactive = false) => new HtmlRenderer(doc, interactive).Render();

        /// <summary>Pages that could not be drawn in the last render (null when all were fine), for the log.</summary>
        public static string LastProblems { get; private set; }

        private string Render()
        {
            var body = new StringBuilder();
            body.AppendLine("<div class=\"routes\" aria-hidden=\"true\">");
            foreach (var section in _pages)
                body.Append("<span class=\"route\" id=\"").Append(E(section.Id)).AppendLine("\"></span>");
            // recap-join-v1: a joined section's id still opens the page it sits on.
            foreach (var section in _doc.Sections.Where(s => s.JoinedTo != null))
                body.Append("<span class=\"route\" id=\"").Append(E(section.Id)).AppendLine("\"></span>");
            foreach (var alias in ChapterRoutes())
                body.Append("<span class=\"route\" id=\"").Append(E(alias.Id)).AppendLine("\"></span>");
            body.AppendLine("</div>");
            // recap-dual-v3: optional summary, never a prerequisite for the complete report.
            var review = new StringBuilder();
            try { WriteReviewDeck(review); }
            catch (Exception e) { _blockProblems.Add("review: " + e); review.Clear(); }
            if (review.Length > 0) body.Append(review);
            WriteNavigation(body, review.Length > 0);
            body.AppendLine("<main class=\"wrap\"><div class=\"pages\">");
            var problems = new List<string>();
            for (int index = 0; index < _pages.Count; index++)
            {
                // A page that fails is replaced by a short notice; every other page still renders.
                var page = new StringBuilder();
                try
                {
                    WritePage(page, index);
                    body.Append(page);
                }
                catch (Exception e)
                {
                    var failed = _pages[index];
                    problems.Add(failed.Id + ": " + e);
                    body.Append("<section class=\"page page-").Append(E(failed.Id)).Append("\" aria-labelledby=\"heading-").Append(index)
                        .Append("\"><div class=\"chapter-head\"><h2 class=\"page-title\" id=\"heading-").Append(index).Append("\">").Append(E(failed.Title))
                        .Append("</h2></div><p class=\"note\">").Append(_doc.Language == "ko" ? "⚠️ 이 페이지를 그리다가 문제가 생겼어요. BepInEx\\LogOutput.log에 원인이 남아 있어요." : "⚠️ This page could not be drawn. BepInEx\\LogOutput.log has the reason.")
                        .AppendLine("</p></section>");
                }
            }
            problems.AddRange(_blockProblems);
            LastProblems = problems.Count == 0 ? null : string.Join("\n", problems);
            body.AppendLine("</div><footer class=\"credits\">");
            foreach (var line in _doc.Footer) body.Append("<p>").Append(E(line)).AppendLine("</p>");
            foreach (var credit in _pictures.Keys.Select(picture => picture.Credit).OfType<ArtworkCredit>().Distinct())
                body.Append("<p><a href=\"").Append(E(credit.Source)).Append("\">").Append(E(credit.Title))
                    .Append("</a> · ").Append(E(credit.Author)).Append(" · <a href=\"").Append(E(credit.LicenseUrl))
                    .Append("\">").Append(E(credit.License)).AppendLine("</a></p>");
            body.AppendLine("</footer></main>");

            var html = new StringBuilder();
            html.AppendLine("<!DOCTYPE html>");
            html.Append("<html lang=\"").Append(E(_doc.Language)).Append("\" data-theme=\"").Append(StartTheme).Append("\" data-default-theme=\"").Append(StartTheme)
                .Append('"').Append(StartsLight ? " class=\"light\"" : "").AppendLine("><head>");
            html.AppendLine("<meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">");
            html.Append("<title>").Append(E(_doc.Title)).AppendLine("</title><style>");
            html.AppendLine(HtmlTheme.Styles);
            html.AppendLine(FunTheme.Styles);
            html.AppendLine(Fun3Theme.Styles);
            html.AppendLine(UiTheme.Styles);
            html.AppendLine(MottaTheme.Styles);
            html.AppendLine(ThemeStyles);
            html.AppendLine(TabIconStyles);
            html.AppendLine(DenseStyles);
            try { html.Append(ClubThemeStyles()); } catch (Exception) { /* the classic colours stay */ }
            WriteRoutes(html);
            if (review.Length > 0) html.AppendLine(ReviewStyles);
            var venue = RecapStage.Automatic ? RecapStage.FromDivision(_doc.Data?.Division) : null;
            if (venue is RecapStage.Scrap or RecapStage.Office) html.AppendLine(RecapStageStyles);
            foreach (var (picture, number) in _pictures)
            {
                // Browsers drop a CSS picture of more than about 2 MB: big photos go in shrunk.
                var bytes = picture.Bytes;
                string mime = picture.Mime;
                if (bytes.Length > 900_000 && ArtworkPixels.SmallPng(bytes, 640) is { } small)
                {
                    bytes = small;
                    mime = "image/png";
                }
                html.Append(".art-").Append(number).Append("{--picture:url('data:").Append(mime)
                    .Append(";base64,").Append(Convert.ToBase64String(bytes)).AppendLine("')}");
            }
            html.Append("</style></head><body");
            if (venue is RecapStage.Scrap or RecapStage.Office) html.Append(" data-recap-stage='").Append(venue).Append("'");
            if (_interactive && !string.IsNullOrEmpty(_doc.KeysHint)) html.Append(" data-keys=\"").Append(E(_doc.KeysHint)).Append('"');
            html.AppendLine(">").Append(body);
            if (_interactive)
            {
                var share = new StringBuilder();
                WriteShareData(share);
                html.Append(share);
            }
            if (_interactive && review.Length > 0) html.Append("<script>").Append(ReviewScript).AppendLine("</script>");
            if (_interactive) html.Append("<script>").Append(HtmlTheme.Script).AppendLine("</script>");
            if (_interactive && _doc.Share != null) html.Append("<script>").Append(HtmlTheme.ShareScript).AppendLine("</script>");
            if (_interactive) html.Append("<script>").Append(HtmlTheme.ReplayScript).AppendLine("</script>");
            if (_interactive) html.Append("<script>").Append(FunTheme.Script).AppendLine("</script>");
            if (_interactive) html.Append("<script>").Append(Fun3Theme.Script).AppendLine("</script>");
            if (_interactive) html.Append("<script>").Append(UiTheme.Script).AppendLine("</script>");
            if (_interactive) html.Append("<script>").Append(MottaTheme.Script).AppendLine("</script>");
            if (_interactive && _aiPrompt != null) html.Append("<script>").Append(HtmlTheme.AiScript).AppendLine("</script>");
            return ScopeSvgIds(html.AppendLine("</body></html>").ToString());
        }

        private IEnumerable<(string Id, string JoinedTo)> ChapterRoutes()
        {
            for (int i = 0; i < 8; ++i)
            {
                var key = ReportBuilder.ReviewKey(i);
                var first = _pages.FirstOrDefault(p => p.TabGroup == i);
                if (first != null && !_doc.Sections.Any(s => s.Id == key)) yield return (key, first.Id);
            }
            if (_pages.Count > 0)
            {
                yield return ("R", _pages[0].Id);
                yield return ("0", _pages[0].Id);
            }
        }

        private void WriteRoutes(StringBuilder h)
        {
            // Targets live above the document pages, so a link can reveal any page and reset its scroll.
            // On older browsers all pages stay visible.
            h.AppendLine("@supports selector(body:has(.route:target)){");
            h.AppendLine(".page,body:has(.route:target) .page{display:none}.page:first-child{display:block}");
            for (int i = 1; i <= _pages.Count; i++)
            {
                string route = $"body:has(.route:nth-child({i}):target)";
                int group = _pages[i - 1].TabGroup;
                h.Append(route).Append(" .page:nth-child(").Append(i).AppendLine("){display:block}");
                h.Append(route).Append(" .tabs .grp-").Append(group).AppendLine("{color:var(--ink);border-color:var(--tab-active);font-weight:700}");
                h.Append(route).Append(" .tabs .grp-").Append(group).AppendLine(" .ti{background:var(--gold);opacity:1}");
                h.Append(route).Append(" .subtabs .sub-").Append(group).AppendLine("{display:inline-flex}");
                h.Append(route).Append(" .subtabs .tab-").Append(i).AppendLine("{color:var(--on-accent);background:var(--gold);border-color:var(--gold)}");
                h.Append(route).Append(" .rail .tab-").Append(i).AppendLine("{color:var(--ink);background:var(--hair);box-shadow:inset 3px 0 var(--gold)}");   // motta-ui-v1
            }
            var joined = _doc.Sections.Where(s => s.JoinedTo != null).Select(s => (Id: s.Id, JoinedTo: s.JoinedTo)).Concat(ChapterRoutes()).ToList();
            for (int k = 0; k < joined.Count; k++)
            {
                int page = _pages.FindIndex(p => p.Id == joined[k].JoinedTo) + 1;
                if (page <= 0) continue;
                string route = $"body:has(.route:nth-child({_pages.Count + k + 1}):target)";
                int group = _pages[page - 1].TabGroup;
                h.Append(route).Append(" .page:nth-child(").Append(page).AppendLine("){display:block}");
                h.Append(route).Append(" .tabs .grp-").Append(group).AppendLine("{color:var(--ink);border-color:var(--tab-active);font-weight:700}");
                h.Append(route).Append(" .subtabs .sub-").Append(group).AppendLine("{display:inline-flex}");
                h.Append(route).Append(" .subtabs .tab-").Append(page).AppendLine("{color:var(--on-accent);background:var(--gold);border-color:var(--gold)}");
                h.Append(route).Append(" .rail .tab-").Append(page).AppendLine("{color:var(--ink);background:var(--hair);box-shadow:inset 3px 0 var(--gold)}");
            }
            h.AppendLine("}");
            // Without a target the cover is open: its group's pages are the ones listed.
            if (_pages.Count > 0)
                h.Append("body:not(:has(.route:target)) .subtabs .sub-").Append(_pages[0].TabGroup).AppendLine("{display:inline-flex}");
        }

        private void WriteNavigation(StringBuilder h, bool showReview)
        {
            h.AppendLine("<header class=\"masthead\"><div class=\"wrap brand\">");
            if (_pages.Count > 0)
            {
                h.Append("<a href=\"#").Append(E(_pages[0].Id)).Append("\">");
                Art(h, _art.Crest, "symbol");
                h.Append(E(_doc.Club ?? _doc.Title)).AppendLine("</a>");
            }
            if (showReview) h.Append("<a class='rd-back' href='#ygr3'>← ").Append(RdText("결산 8장", "Season review")).Append("</a>");
            if (_doc.OtherSeasons.Count == 0)
                h.Append("<span class=\"season\">").Append(E(_doc.CoverTitle)).AppendLine("</span></div>");
            else
            {
                // motta-ui-v1: the menu says what it holds ("지난 결산"), not only this season's name.
                h.Append("<details class=\"season-pick\"><summary class=\"season\">").Append(E(_doc.CoverTitle));
                if (!string.IsNullOrEmpty(_doc.PastTitle)) h.Append(" · ").Append(E(_doc.PastTitle));
                h.Append(" ▾</summary><div class=\"season-menu\">");
                if (!string.IsNullOrEmpty(_doc.OtherSeasonsTitle)) h.Append("<p>").Append(E(_doc.OtherSeasonsTitle)).Append("</p>");
                h.Append("<span class=\"current\">").Append(E(_doc.CoverTitle)).Append("</span>");
                foreach (var (label, href) in _doc.OtherSeasons)
                    h.Append("<a href=\"").Append(E(href)).Append("\">").Append(E(label)).Append("</a>");
                h.AppendLine("</div></details></div>");
            }
            // Main tabs: one per group, opening its first page. Below them, the pages of the open group.
            h.Append("<div class=\"nav-wrap\"><nav class=\"wrap tabs\" aria-label=\"").Append(E(_doc.SectionMenu)).AppendLine("\">");
            for (int index = 0; index < _pages.Count; index++)
            {
                var section = _pages[index];
                if (index > 0 && section.TabGroup == _pages[index - 1].TabGroup) continue;
                string label = section.TabGroup >= 0 && section.TabGroup < _doc.TabGroupNames.Count && !string.IsNullOrEmpty(_doc.TabGroupNames[section.TabGroup])
                    ? _doc.TabGroupNames[section.TabGroup] : section.TabLabel ?? section.Title;
                Link(h, section, label, "grp-" + section.TabGroup + (index == 0 ? " tab-1" : ""), GroupIcon(section.TabGroup));
            }
            h.AppendLine("</nav>");
            h.Append("<nav class=\"wrap subtabs\" aria-label=\"").Append(E(_doc.SectionMenu)).AppendLine("\">");
            for (int index = 0; index < _pages.Count; index++)
            {
                var section = _pages[index];
                if (_pages.Count(s => s.TabGroup == section.TabGroup) < 2) continue;
                Link(h, section, section.TabLabel ?? section.Title, "sub sub-" + section.TabGroup + " tab-" + (index + 1));
            }
            h.AppendLine("</nav></div></header>");
            WriteRail(h);   // motta-ui-v1: wide screens list every page on the left instead of the tabs
        }

        private void WritePage(StringBuilder h, int index)
        {
            var section = _pages[index];
            h.Append("<section class=\"page page-").Append(E(section.Id)).Append("\" aria-labelledby=\"heading-")
                .Append(index).AppendLine("\">");
            if (section.Id == "summary")
            {
                WritePager(h, index, "pager-top cover-pager");
                WriteCover(h, section, index);
                WriteJoined(h, section);
            }
            else
            {
                var band = ReportArtwork.Band(section.Id);
                h.AppendLine(band != null ? "<div class=\"chapter-head has-band\">" : "<div class=\"chapter-head\">");
                Art(h, band, "page-band");   // recap-art-v2: dark looks only (CSS hides it on the light ones)
                h.Append("<h2 class=\"page-title\" id=\"heading-").Append(index).Append("\">").Append(E(section.Title)).AppendLine("</h2>");
                WritePager(h, index, "pager-top");
                h.AppendLine("</div>");
                WriteJoined(h, section);
                if (section.Id == "fans" && _interactive && _aiPrompt != null) WriteAiBox(h);
            }

            WritePager(h, index, "pager-bottom");
            h.AppendLine("</section>");
        }

        private void WriteJoined(StringBuilder h, ReportSection section)
        {
            foreach (var part in _doc.PageParts(section))
            {
                if (part == section) { if (section.Id != "summary") WriteBody(h, part); continue; }
                if (part.Blocks.Count == 0) continue;
                // recap-join-v1: a joined section under its own small heading, with its usual layout.
                h.Append("<div class=\"joined joined-").Append(E(part.Id)).AppendLine("\">");
                h.Append("<h3 class=\"joined-title\">").Append(E(part.Title)).AppendLine("</h3>");
                WriteBody(h, part);
                h.AppendLine("</div>");
            }
        }

        private void WriteBody(StringBuilder h, ReportSection section)
        {
            switch (section.Id)
            {
                case "league": WriteCompetitions(h, section); break;
                case "lineup": WriteLineup(h, section); break;
                case "transfers": WriteTransfers(h, section); break;
                case "finances": WriteFinances(h, section); break;
                case "awards": WriteAwards(h, section); break;
                case "outlook": GroupGrid(h, section.Blocks); break;
                case "now": WriteNow(h, section); break;
                case "lab": GroupGrid(h, section.Blocks); break;   // recap-lab-v1: two cards a row
                case "players": WritePlayers(h, section); break;
                case "board": WriteBoard(h, section); break;
                default: Pane(h, section.Blocks); break;
            }
        }

        private void WritePager(StringBuilder h, int index, string css)
        {
            h.Append("<nav class=\"pager ").Append(css).Append("\" aria-label=\"")
                .Append(E(_doc.SectionMenu)).AppendLine("\">");
            if (index > 0)
                Link(h, _pages[index - 1], "← " + _doc.PreviousPage, "previous");
            var position = _pages[index].PagePosition;
            if (!string.IsNullOrEmpty(position))
                h.Append("<span class=\"page-position\">").Append(E(position)).AppendLine("</span>");
            if (index + 1 < _pages.Count)
                Link(h, _pages[index + 1], _doc.NextPage + " →", "next");
            h.AppendLine("</nav>");
        }

        private void WriteCover(StringBuilder h, ReportSection section, int index)
        {
            // motta-ui-v1: "중간 결산 · 리그 N경기 남음" as a strip above the cover box.
            if (_doc.Notice != null) h.Append("<p class=\"notice strip\">").Append(E(_doc.Notice)).AppendLine("</p>");
            var scene = ReportArtwork.Scene;
            h.AppendLine(scene != null ? "<div class=\"hero has-band\">" : "<div class=\"hero\">");
            Art(h, scene, "page-band hero-band");   // recap-art-v2: the same dimmed stadium as the in-FM cover, dark looks only
            h.AppendLine("<div class=\"hero-brand\">");
            Art(h, _art.Crest, "crest");
            h.AppendLine("<div class=\"hero-copy\">");
            if (!string.IsNullOrEmpty(_doc.Banner))
                h.Append("<p class=\"band-tag\">").Append(E(_doc.Banner)).AppendLine("</p>");
            h.Append("<h1 id=\"heading-").Append(index).Append("\">").Append(E(_doc.Club ?? _doc.Title)).AppendLine("</h1>");
            h.Append("<h2>").Append(E(_doc.CoverTitle));
            Art(h, ReportArtwork.Seal(_doc.Seal), "cover-seal");   // yic-v2: the season's seal (명장 · 절정 · 승 · 무 · 패)
            h.AppendLine("</h2>");
            h.Append("<p class=\"subtitle\">").Append(E(_doc.Subtitle)).AppendLine("</p>");
            if (_pages.Count > index + 1) Link(h, _pages[index + 1], _doc.StartReview + " →", "cta");
            h.AppendLine("</div></div>");
            // motta-cover-v1 (jacob 12-11, from MOTTA's recap): the season's numbers always sit in the cover box; the trophies
            // (won in gold, the rest as grey shadows) get their own row under it; without numbers the shelf stays in the box.
            var shelves = section.Blocks.OfType<TrophyShelf>().ToList();
            bool tilesInHero = _doc.Tiles.Count > 0;
            if (tilesInHero)
            {
                h.AppendLine("<div class=\"tiles hero-tiles\">");
                int tileAt = 0;
                foreach (var (label, value) in _doc.Tiles)
                {
                    string note = tileAt < _doc.TileNotes.Count ? _doc.TileNotes[tileAt] : null;
                    tileAt++;
                    h.Append("<div class=\"tile\"><div class=\"label\">").Append(E(label))
                        .Append("</div><div class=\"value\">").Append(E(value)).Append("</div>");
                    if (!string.IsNullOrEmpty(note))
                        h.Append("<div class=\"tnote").Append(note.Contains("▲") ? " up" : note.Contains("▼") ? " down" : "").Append("\">").Append(E(note)).Append("</div>");
                    h.AppendLine("</div>");
                }
                h.AppendLine("</div>");
            }
            else foreach (var trophies in shelves) WriteTrophies(h, trophies);
            h.AppendLine("</div>");
            if (tilesInHero) foreach (var trophies in shelves) Guard(h, part => WriteTrophyRow(part, trophies));
            Pane(h, section.Blocks.Where(block => block is not TrophyShelf));
            // motta-ui-v1: the season wrap / MVP pack shortcuts are one small row at the end, not two big banners on top.
            Guard(h, part => WriteSpotlight(part, compact: true));
        }

        private void WriteTrophies(StringBuilder h, TrophyShelf trophies)
        {
            h.Append("<div class=\"shelf\"><h3>").Append(E(trophies.Title)).AppendLine("</h3>");
            if (trophies.Competitions.Count == 0)
            {
                h.Append("<p class=\"note\">").Append(E(trophies.EmptyMessage)).AppendLine("</p></div>");
                return;
            }
            h.AppendLine("<ul>");
            bool drawn = false;
            foreach (var trophy in trophies.Competitions)
            {
                h.Append("<li>");
                drawn |= _art.Trophy(trophy) == null;
                TrophyArt(h, _art.TrophyOrDrawn(trophy), "cup trophy-art");   // drawn-trophy-v1
                h.Append("<span>").Append(E(trophies.Caption(trophy))).AppendLine("</span></li>");
            }
            h.AppendLine("</ul>");
            // drawn-trophy-v1: a pack's real trophy always wins, so say how to get one.
            if (drawn) h.AppendLine("<p class=\"note trophy-pack-hint\">FM 그래픽 폴더에 트로피 팩을 넣으면 진짜 트로피 사진으로 나와요.</p>");
            h.AppendLine("</div>");
        }

        private void WriteCompetitions(StringBuilder h, ReportSection section)
        {
            var cards = section.Blocks.OfType<CompetitionCard>().ToArray();
            if (cards.Length > 0)
            {
                h.AppendLine("<div class=\"competitions\">");
                foreach (var card in cards)
                {
                    h.Append(card.Winner ? "<article class=\"match-card won\">" : "<article class=\"match-card\">");
                    h.Append("<div class=\"match-cover\"><div><h3>").Append(E(card.Name)).AppendLine("</h3>");
                    if (!string.IsNullOrEmpty(card.Outcome))
                        h.Append("<p class=\"match-result\">").Append(E(card.Outcome)).AppendLine("</p>");
                    h.AppendLine("</div>");
                    TrophyArt(h, card.Winner ? _art.TrophyOrDrawn(card.Name) : _art.Trophy(card.Name), "trophy-art");
                    h.AppendLine("</div>");
                    Block(h, card.Facts);
                    h.AppendLine("</article>");
                }
                h.AppendLine("</div>");
            }
            var rest = WriteChartPair(h, section.Blocks.Where(block => block is not CompetitionCard).ToList());
            GroupGrid(h, rest.Where(block => block is not SeasonChart));
        }

        /// <summary>
        /// The season chart with the monthly league table beside it ("chart.monthly" up to the next
        /// heading). Returns the blocks still to write.
        /// </summary>
        private List<Block> WriteChartPair(StringBuilder h, List<Block> blocks)
        {
            int at = blocks.FindIndex(b => b is SeasonChart);
            if (at < 0) return blocks;
            var chart = (SeasonChart)blocks[at];
            var rest = blocks.Where((b, i) => i != at).ToList();
            int monthly = rest.FindIndex(b => b is Subheading { Key: "chart.monthly" });
            if (monthly < 0)
            {
                WriteSeasonChart(h, chart);
                return rest;
            }
            int end = rest.FindIndex(monthly + 1, b => b is Subheading || b is SeasonChart);
            if (end < 0) end = rest.Count;
            // The recent games ("now" page) fill the room under the months.
            int extraEnd = end;
            if (end < rest.Count && rest[end] is Subheading { Key: "now.form" })
            {
                extraEnd = rest.FindIndex(end + 1, b => b is Subheading || b is SeasonChart);
                if (extraEnd < 0) extraEnd = rest.Count;
            }
            h.AppendLine("<div class=\"chart-pair\"><div class=\"chart-pair-main\">");
            WriteSeasonChart(h, chart);
            h.AppendLine("</div><div class=\"chart-pair-side\">");
            Group(h, rest.Skip(monthly).Take(end - monthly));
            if (extraEnd > end) Group(h, rest.Skip(end).Take(extraEnd - end));
            h.AppendLine("</div></div>");
            rest.RemoveRange(monthly, extraEnd - monthly);
            return rest;
        }

        private void WriteLineup(StringBuilder h, ReportSection section)
        {
            var pitches = section.Blocks.OfType<Pitch>().ToList();
            var pitch = pitches.FirstOrDefault();
            if (pitch == null) { Pane(h, section.Blocks); return; }
            if (pitches.Count > 1)
            {
                // The most used eleven beside the best eleven, the details below.
                h.AppendLine("<div class=\"split lineup-split\">");
                foreach (var shown in pitches.Take(2)) Block(h, shown);
                h.AppendLine("</div>");
                Pane(h, section.Blocks.Where(block => block is not Pitch));
                return;
            }
            h.AppendLine("<div class=\"split lineup-split\">");
            Block(h, pitch);
            Pane(h, section.Blocks.Where(block => block != pitch));
            h.AppendLine("</div>");
        }

        private void WriteTransfers(StringBuilder h, ReportSection section)
        {
            var metrics = section.Blocks.OfType<Facts>().FirstOrDefault();
            if (metrics != null)
            {
                h.AppendLine("<div class=\"transfer-metrics\">");
                Block(h, metrics);
                h.AppendLine("</div>");
            }
            GroupGrid(h, section.Blocks.Where(block => block != metrics));
        }

        private void WriteFinances(StringBuilder h, ReportSection section)
        {
            var overall = section.Blocks.OfType<Facts>().FirstOrDefault();
            var groups = Groups(section.Blocks.Where(block => block != overall));
            if (overall != null && groups.Count > 0)
            {
                h.AppendLine("<div class=\"finance-board\">");
                Group(h, groups[0]);
                h.AppendLine("<div class=\"group finance-summary\">");
                Block(h, overall);
                var merchandise = groups.FirstOrDefault(group => group[0] is Subheading { Key: "details.merchandise" });
                if (merchandise != null && _art.Kit != null)
                {
                    h.AppendLine("<div class=\"finance-merch\"><div>");
                    foreach (var block in merchandise) Block(h, block);
                    h.AppendLine("</div>");
                    Art(h, _art.Kit, "finance-kit");
                    h.AppendLine("</div>");
                    groups.Remove(merchandise);
                }
                h.AppendLine("</div></div>");
                groups.RemoveAt(0);
            }
            else if (overall != null) Pane(h, new[] { overall });
            h.AppendLine("<div class=\"group-grid\">");
            foreach (var group in groups) Group(h, group);
            h.AppendLine("</div>");
        }

        private void WriteAwards(StringBuilder h, ReportSection section)
        {
            if (section.Blocks.FirstOrDefault() is SeasonMvp mvp) WriteMvp(h, mvp);
            var groups = Groups(section.Blocks.Where(block => block is not SeasonMvp));
            if (groups.Count == 0) return;
            var records = groups.Where(group => group[0] is Subheading { Key: "details.seasonleaders" or "details.clubrecords" }).Reverse()
                .Concat(groups.Where(group => group[0] is Subheading { Key: "mile.title" })).ToArray();   // recap-mile-v1: milestones under the records
            var awards = groups.Except(records).ToArray();
            h.Append(records.Length > 0 ? "<div class=\"split awards-board\">" : "<div>");
            h.AppendLine("<div class=\"award-stack\">");
            foreach (var group in awards) Group(h, group);
            h.AppendLine("</div>");
            if (records.Length > 0)
            {
                h.AppendLine("<div class=\"award-stack\">");
                foreach (var group in records) Group(h, group);
                h.AppendLine("</div>");
            }
            h.AppendLine("</div>");
        }

        private static List<List<Block>> Groups(IEnumerable<Block> blocks)
        {
            var groups = new List<List<Block>>();
            foreach (var block in blocks)
            {
                if (groups.Count == 0 || block is Subheading) groups.Add(new List<Block>());
                groups[^1].Add(block);
            }
            return groups;
        }

        /// <summary>
        /// The "now" page: where we stand, the next games and the leading players on the left, the
        /// league table on the right; the season chart across the page below, then the rest.
        /// </summary>
        private void WriteNow(StringBuilder h, ReportSection section)
        {
            var blocks = section.Blocks.ToList();
            int table = blocks.FindIndex(b => b is Subheading { Key: "now.table" });
            if (table <= 0)
            {
                GroupGrid(h, blocks);
                return;
            }
            int end = blocks.FindIndex(table + 1, b => b is Subheading || b is SeasonChart);
            if (end < 0) end = blocks.Count;
            h.AppendLine("<div class=\"now-top\"><div class=\"now-left\">");
            foreach (var group in Groups(blocks.Take(table))) Group(h, group);
            h.AppendLine("</div><div class=\"now-right\">");
            Group(h, blocks.Skip(table).Take(end - table));
            h.AppendLine("</div></div>");
            var rest = WriteChartPair(h, blocks.Skip(end).ToList());
            if (rest.Count > 0) GroupGrid(h, rest);
        }

        private void GroupGrid(StringBuilder h, IEnumerable<Block> blocks)
        {
            h.AppendLine("<div class=\"group-grid\">");
            foreach (var group in Groups(blocks)) Group(h, group);
            h.AppendLine("</div>");
        }

        private void Group(StringBuilder h, IEnumerable<Block> blocks)
        {
            var list = blocks as IList<Block> ?? blocks.ToList();
            bool wide = list.Any(block => block is PlayerCards || block is GrowthChart || block is GradeCard || block is MvpVote || block is AwayConquest || block is BigMatches || block is SeasonFlow || block is DerbyCard || block is StockBoard || block is MonthReport || block is CareerRoad || block is YouthAlbum || block is WrappedDeck || block is JinxReport || block is ManagerTypeCard || block is FutSquad || block is FutBinder || block is FutMovers || block is FutTrend || block is TotsHall || block is FutPack || block is ConquestDex || block is BlackMuseum || block is SeasonWeather || block is SeasonChart || block is Subheading { Key: "verdict.title" or "now.table" or "now.sides" or "xbook.ledger" });
            h.AppendLine(wide ? "<div class=\"group wide\">" : "<div class=\"group\">");
            blocks = list;
            foreach (var block in blocks) Block(h, block);
            h.AppendLine("</div>");
        }

        private void Pane(StringBuilder h, IEnumerable<Block> blocks)
        {
            h.AppendLine("<div class=\"pane\">");
            foreach (var block in blocks) Block(h, block);
            h.AppendLine("</div>");
        }

        private void WritePitch(StringBuilder h, Pitch pitch)
        {
            h.Append("<figure class=\"pitch\"><figcaption>").Append(E(pitch.Caption))
                .Append("</figcaption><div class=\"pitch-field\" style=\"--pitch-lines:")
                .Append(pitch.Lines.Count).AppendLine("\">");
            h.AppendLine("<span class=\"circle\" aria-hidden=\"true\"></span><span class=\"box north\" aria-hidden=\"true\"></span><span class=\"box south\" aria-hidden=\"true\"></span>");
            string width = Pitch.SlotWidthPercent.ToString(CultureInfo.InvariantCulture);
            foreach (var line in pitch.Lines)
            {
                h.AppendLine("<div class=\"pitch-line\">");
                float previousRight = 0f;
                foreach (var player in line)
                {
                    float left = player.X - Pitch.SlotWidthPercent / 2f;
                    h.Append("<div class=\"slot\" style=\"margin-left:")
                        .Append((left - previousRight).ToString("0.##", CultureInfo.InvariantCulture))
                        .Append("%;width:").Append(width).Append("%\">");
                    previousRight = left + Pitch.SlotWidthPercent;
                    if (player.Name == "-") h.Append("<span class=\"player-dot\" aria-hidden=\"true\"></span>");
                    else KitShirt(h, player.Number);
                    h.Append("<span class=\"player-name\">").Append(E(player.Name)).AppendLine("</span>");
                    h.Append("<span class=\"pitch-meta\"><span class=\"pitch-rating\">").Append(E(player.Rating ?? "-")).Append("</span>");
                    if (player.Goals > 0 || player.Assists > 0)
                    {
                        h.Append("<span class=\"pitch-ga\">");
                        if (player.Goals > 0) h.Append("<i class=\"ga-g\" title=\"").Append(E(_doc.GoalsLabel)).Append("\">").Append(GaBall).Append(player.Goals.ToString(CultureInfo.InvariantCulture)).Append("</i>");
                        if (player.Assists > 0) h.Append("<i class=\"ga-a\" title=\"").Append(E(_doc.AssistsLabel)).Append("\">").Append(GaBoot).Append(player.Assists.ToString(CultureInfo.InvariantCulture)).Append("</i>");
                        h.Append("</span>");
                    }
                    h.AppendLine("</span>");
                    h.AppendLine("</div>");
                }
                h.AppendLine("</div>");
            }
            h.AppendLine("</div></figure>");
        }

        private void WriteMvp(StringBuilder h, SeasonMvp mvp)
        {
            h.AppendLine("<article class=\"season-mvp\">");
            PlayerArt(h, mvp.Portrait, "mvp-portrait");
            h.Append("<div class=\"mvp-copy\"><p class=\"mvp-label\">").Append(E(mvp.Title))
                .Append("</p><h3 class=\"mvp-name\">").Append(E(mvp.Name)).AppendLine("</h3>");
            Block(h, mvp.Stats);
            h.Append("<p class=\"mvp-selection\">").Append(E(mvp.Selection)).AppendLine("</p></div></article>");
        }

        // One block that fails to draw is left out; the page and the rest of the report still render.
        private readonly List<string> _blockProblems = new List<string>();

        private void Block(StringBuilder h, Block block)
        {
            var part = new StringBuilder();
            try
            {
                BlockCore(part, block);
                h.Append(part);
            }
            catch (Exception e)
            {
                _blockProblems.Add((block?.GetType().Name ?? "null") + ": " + e);
            }
        }

        private void BlockCore(StringBuilder h, Block block)
        {
            switch (block)
            {
                case Paragraph p:
                    h.Append("<p>").Append(E(p.Text)).AppendLine("</p>");
                    break;
                case Keywords k when k.Items.Count > 0:
                    h.Append(k.Style == "stamp" ? "<div class=\"keywords stamps\" aria-label=\"" : "<div class=\"keywords\" aria-label=\"").Append(E(k.Title)).Append("\">");
                    foreach (var item in k.Items) h.Append("<span>").Append(E(item)).Append("</span>");
                    h.AppendLine("</div>");
                    break;
                case Note n:
                    h.Append("<p class=\"note\">").Append(E(n.Text)).AppendLine("</p>");
                    break;
                case Subheading s:
                    h.Append("<h3>").Append(E(s.Text)).AppendLine("</h3>");
                    if (!string.IsNullOrEmpty(s.Conclusion)) RdConclusion(h, s.Conclusion);
                    break;
                case Bullets b:
                    h.AppendLine(b.Feedback == FeedbackTone.None ? "<ul>" : "<ul class=\"rated-feedback\">");
                    foreach (var item in b.Items)
                    {
                        h.Append("<li>");
                        if (b.Feedback == FeedbackTone.Positive) h.Append("<span class=\"feedback-icon positive-smile\" aria-hidden=\"true\">☺</span>");
                        if (b.Feedback == FeedbackTone.Negative) h.Append("<span class=\"feedback-icon negative-dot\" aria-hidden=\"true\"></span>");
                        h.Append("<span>").Append(E(item)).AppendLine("</span></li>");
                    }
                    h.AppendLine("</ul>");
                    break;
                case SeasonMvp mvp: WriteMvp(h, mvp); break;
                case TrophyShelf trophies: WriteTrophies(h, trophies); break;
                case Pitch pitch: WritePitch(h, pitch); break;
                case Facts f when f.Items.Count > 0:
                    h.AppendLine("<dl class=\"facts\">");
                    for (int i = 0; i < f.Items.Count; i++)
                    {
                        var (label, value) = f.Items[i];
                        string style = AmountClass(f.SignAt(i));
                        h.Append("<div><dt>").Append(E(label)).Append("</dt><dd");
                        if (style != null) h.Append(" class=\"").Append(style).Append('\"');
                        h.Append('>').Append(E(value)).AppendLine("</dd></div>");
                    }
                    h.AppendLine("</dl>");
                    break;
                case Table t: WriteTable(h, t); break;
                case SeasonChart chart: WriteSeasonChart(h, chart); break;
                case Timeline timeline: WriteTimeline(h, timeline); break;
                case PlayerGrowth growth: WriteGrowth(h, growth); break;
                case AchievementShelf shelf: WriteBadges(h, shelf); break;
                case Leaderboard board: WriteLeaderboard(h, board); break;
                case Headlines news: WriteHeadlines(h, news); break;
                case PlayerHonours honours: WriteHonours(h, honours); break;
                case MonthlyHeatmap heat: WriteHeatmap(h, heat); break;
                case AchievementCodex codex: WriteCodex(h, codex); break;
                case TeamProfile profile: WriteProfile(h, profile); break;
                case CareerGraph graph: WriteCareerGraph(h, graph); break;
                case ManagerLevelCard level: WriteLevel(h, level); break;
                case TrophyRoom room: WriteTrophyRoom(h, room); break;
                case Newspaper paper: WriteNewspaper(h, paper); break;
                case AwardsCeremony ceremony: WriteCeremony(h, ceremony); break;
                case TeamStyleCard style: WriteStyle(h, style); break;
                case GradeCard grade: WriteGrade(h, grade); break;
                case CoverTeasers teasers: WriteCoverTeasers(h, teasers); break;
                case MvpVote vote: WriteMvpVote(h, vote); break;
                case FanFeed fans: WriteFanFeed(h, fans); break;
                case DerbyCard derby: WriteDerby(h, derby); break;
                case StockBoard stocks: WriteStocks(h, stocks); break;
                case MonthReport months: WriteMonths(h, months); break;
                case CareerRoad road: WriteRoad(h, road); break;
                case WrappedDeck deck: Guard(h, part => WriteWrapped(part, deck)); break;
                case JinxReport jinx: Guard(h, part => WriteJinx(part, jinx)); break;
                case ManagerTypeCard managerType: Guard(h, part => WriteManagerType(part, managerType)); break;
                case FutSquad futSquad: Guard(h, part => WriteFutSquad(part, futSquad)); break;
                case FutBinder futBinder: Guard(h, part => WriteFutBinder(part, futBinder)); break;
                case FutMovers futMovers: Guard(h, part => WriteFutMovers(part, futMovers)); break;
                case FutTrend futTrend: Guard(h, part => WriteFutTrend(part, futTrend)); break;
                case TotsHall totsHall: Guard(h, part => WriteTotsHall(part, totsHall)); break;
                case FutPack futPack: Guard(h, part => WriteFutPack(part, futPack)); break;
                case ConquestDex conquestDex: Guard(h, part => WriteConquestDex(part, conquestDex)); break;
                case BlackMuseum museum: Guard(h, part => WriteMuseum(part, museum)); break;
                case SeasonWeather weather: Guard(h, part => WriteWeather(part, weather)); break;
                case ChallengeBoard challenges: Guard(h, part => WriteChallenges(part, challenges)); break;
                case YouthAlbum album: WriteAlbum(h, album); break;
                case AiCorner corner: Guard(h, part => WriteAiCorner(part, corner)); break;
                case RivalFanFeed rivalFans: Guard(h, part => WriteRivalFans(part, rivalFans)); break;
                case AiDocumentary documentary: Guard(h, part => WriteDocumentary(part, documentary)); break;
                case BigMatches bigMatches: WriteBigMatches(h, bigMatches); break;
                case SeasonFlow flow: Guard(h, part => WriteSeasonFlow(part, flow)); break;   // motta-flow-v1
                case AwayConquest conquest: WriteConquest(h, conquest); break;
                case PlayerCards playerCards: WritePlayerCards(h, playerCards); break;
                case GrowthChart growthChart: WriteGrowthChart(h, growthChart); break;
                case CareerTimeline careerTimeline: WriteTimelineCards(h, careerTimeline); break;
                case SeasonReplay replay: WriteReplay(h, replay); break;
            }
        }

        private void WriteTable(StringBuilder h, Table table)
        {
            h.AppendLine("<div class=\"table-scroll\" tabindex=\"0\"><table><thead><tr>");
            for (int i = 0; i < table.Headers.Length; i++)
                h.Append(IsNumeric(table, i) ? "<th class=\"num\" scope=\"col\">" : "<th scope=\"col\">")
                    .Append(E(table.Headers[i])).Append("</th>");
            h.AppendLine("</tr></thead><tbody>");
            double largest = table.Effects.Select(Math.Abs).DefaultIfEmpty(1).Max();
            for (int index = 0; index < table.Rows.Count; index++)
            {
                var row = table.Rows[index];
                string rowClass = (table.RowZones.TryGetValue(index, out var zone) ? "zone-" + zone : "")
                    + (table.HighlightRow == index ? " mine" : "") + (table.GroupRows.Contains(index) ? " group" : "");
                h.Append(rowClass.Length == 0 ? "<tr>" : "<tr class=\"" + E(rowClass.Trim()) + "\">");
                for (int i = 0; i < row.Length; i++)
                {
                    double effect = i == row.Length - 1 && index < table.Effects.Count ? table.Effects[index] : 0;
                    if (effect != 0 && largest > 0)
                    {
                        string share = (Math.Abs(effect) / largest * 56).ToString("0.#", CultureInfo.InvariantCulture);
                        h.Append("<td class=\"num ").Append(AmountClass(FinanceChange.Sign(effect))).Append("\">");
                        h.Append("<div class=\"effect\"><span aria-hidden=\"true\" style=\"--share:").Append(share)
                            .Append("%\"></span>").Append(E(row[i])).Append("</div></td>");
                    }
                    else
                    {
                        string tone = table.CellTones.TryGetValue((index, i), out var cellTone) ? " tone-" + cellTone : "";
                        h.Append(IsNumeric(table, i) ? "<td class=\"num" + tone + "\">" : tone.Length > 0 ? "<td class=\"" + tone.Trim() + "\">" : "<td>");
                        if (table.Artwork.TryGetValue((index, i), out var image))
                        {
                            h.Append("<span class=\"illustrated-cell\">");
                            Art(h, image, "table-portrait");
                            h.Append("<span>").Append(E(row[i])).Append("</span></span>");
                        }
                        else h.Append(E(row[i]));
                        h.Append("</td>");
                    }
                }
                h.AppendLine("</tr>");
            }
            h.AppendLine("</tbody></table></div>");
        }

        private void Art(StringBuilder h, ArtworkImage image, string classes)
        {
            if (image?.Bytes == null) return;
            if (!_pictures.TryGetValue(image, out int id)) _pictures.Add(image, id = _pictures.Count + 1);
            h.Append("<span class=\"art art-").Append(id).Append(' ').Append(classes).AppendLine("\" aria-hidden=\"true\"></span>");
        }

        /// <summary>A player's picture: the face, else the club kit, else a drawn shirt, so no player is a blank dot.</summary>
        private void PlayerArt(StringBuilder h, ArtworkImage image, string classes)
        {
            if (image?.Bytes != null) { Art(h, image, classes); return; }
            if (_art.Kit?.Bytes != null) { Art(h, _art.Kit, classes + " kit-fallback"); return; }
            h.Append("<svg class=\"shirt-icon ").Append(classes).Append("\" viewBox=\"0 0 32 32\" aria-hidden=\"true\">")
                .Append("<path d=\"M11 3.5 4 7.5l2.6 6 3-1.3V29h12.8V12.2l3 1.3 2.6-6-7-4c-.8 2.3-2.6 3.6-5 3.6s-4.2-1.3-5-3.6Z\"/>")
                .Append("<path class=\"shirt-trim\" d=\"M11 3.5c.8 2.3 2.6 3.6 5 3.6s4.2-1.3 5-3.6\"/></svg>");
        }

        /// <summary>A shirt in the club's colour with the player's number, as on the game's own pitch view.</summary>
        private void KitShirt(StringBuilder h, string number)
        {
            var (r, g, b) = _art.ClubColor;
            string fill = "#" + r.ToString("x2") + g.ToString("x2") + b.ToString("x2");
            bool light = 0.299 * r + 0.587 * g + 0.114 * b > 160;
            string ink = light ? "#111827" : "#ffffff";
            h.Append("<svg class=\"kit-shirt\" viewBox=\"0 0 40 40\" aria-hidden=\"true\">")
                .Append("<path d=\"M13.5 4 4 9l3.4 8.2 4-1.8V36h17.2V15.4l4 1.8L36 9l-9.5-5c-1 3-3.5 4.8-6.5 4.8S14.5 7 13.5 4Z\" fill=\"").Append(fill)
                .Append("\" stroke=\"rgba(0,0,0,.45)\" stroke-width=\"1.2\" stroke-linejoin=\"round\"/>")
                .Append("<path d=\"M13.5 4c1 3 3.5 4.8 6.5 4.8s5.5-1.8 6.5-4.8\" fill=\"none\" stroke=\"").Append(ink).Append("\" stroke-opacity=\".55\" stroke-width=\"1.6\"/>")
                .Append("<path d=\"M4 9l3.4 8.2M36 9l-3.4 8.2\" stroke=\"").Append(ink).Append("\" stroke-opacity=\".35\" stroke-width=\"1.4\"/>");
            if (!string.IsNullOrEmpty(number))
                h.Append("<text x=\"20\" y=\"27.5\" text-anchor=\"middle\" font-size=\"").Append(number.Length > 2 ? "9" : "12")
                    .Append("\" font-weight=\"800\" fill=\"").Append(ink).Append("\">").Append(E(number)).Append("</text>");
            h.Append("</svg>");
        }

        private void TrophyArt(StringBuilder h, ArtworkImage image, string classes)
        {
            if (image?.Bytes is not byte[] bytes) return;
            h.Append("<span class=\"trophy-display\" aria-hidden=\"true\"");
            if (image.FeatherTrophyEdges && ArtworkPixels.AspectRatio(bytes) is double ratio)
                h.Append(" style=\"--trophy-aspect:").Append(ratio.ToString("0.####", CultureInfo.InvariantCulture)).Append('"');
            h.Append('>');
            Art(h, image, image.FeatherTrophyEdges ? classes + " trophy-photo" : classes);
            h.AppendLine("</span>");
        }

        // tab-ico-v1: the masks are drawn for the old 11 tabs (cover, now, wrapped, competitions, players, cards, transfers &
        // finances, club & fans, career, achievements, next); the six tabs since tabs6-v1 pick the matching one.
        internal static readonly int[] GroupIcons = { 0, 3, 4, 6, 8, 7, 7, 8 };
        internal static int GroupIcon(int group) => group >= 0 && group < GroupIcons.Length ? GroupIcons[group] : -1;

        private static void Link(StringBuilder h, ReportSection target, string label, string css = null, int iconGroup = -1)
        {
            h.Append("<a href=\"#").Append(E(target.Id)).Append('"');
            if (css != null) h.Append(" class=\"").Append(css).Append('"');
            h.Append('>');
            if (iconGroup >= 0 && iconGroup < TabIconCount)
                h.Append("<span class=\"ti ti-").Append(iconGroup).Append("\" aria-hidden=\"true\"></span>");
            h.Append(E(label)).AppendLine("</a>");
        }

        private static bool IsNumeric(Table t, int column) => t.Numeric != null && column < t.Numeric.Length && t.Numeric[column];
        private static string AmountClass(AmountSign sign) =>
            sign == AmountSign.Positive ? "gain" : sign == AmountSign.Negative ? "cost" : null;
        private static string E(string text) => WebUtility.HtmlEncode(text ?? "");
    }
}
