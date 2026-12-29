using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // season-story-v1 (jacob 12-28 "스토리로보기 … 단추하나", "근데 그러면 스토리로보기도뜨고 시즌결산도 떠?"): the finished season as wide cards over the recap, from one small button on
    // the recap. It never opens by itself. A card moves for about two seconds and then stands still: nothing is drawn until the next press.
    // big-season-v1 inside FM: a title, a promotion or a relegation gets its own band above the first chapter; every other season keeps its first page.
    internal sealed partial class ReportPanel
    {
        private sealed class A3StoryView
        {
            internal VisualElement Root, Card, Canvas, Shots; internal readonly CastView Pen = new(); internal readonly CastInk Ink = new(); internal readonly Dictionary<string, VisualElement> Pictures = new(StringComparer.Ordinal);
            internal RecapStory Story; internal RxBindings Bind; internal int At, Answer = -1; internal float T, BoxW, BoxH, MoveOn; internal DateTime Last; internal bool Still, Failed;
        }

        private A3StoryView _a3Story;

        private bool A3StoryCan => !_a3Mid && Rx?.Data != null && A3FunNow && !LiveMatch.LiveNow && (Rx.Cover.Position ?? 0) > 0;

        private void A3StoryButton(VisualElement host, bool rail) { if (A3StoryCan) RxButton(rail ? RxLine(host, RxRow, RxGap) : host, "스토리로 보기", A3StoryOpen, false, rail ? 1f : 0f); }

        private void A3StoryOpen()
        {
            A3StoryDrop(); if (!A3StoryCan || _box == null) return;
            RecapStory story = null; try { story = A3FunBook?.Story ?? A3StoryOwn(); } catch (Exception e) { Plugin.L.LogWarning("[story] data: " + e.Message); }
            if (story == null) return;
            story.HasFace = id => A3StoryArt("f" + id) != null;
            var v = _a3Story = new A3StoryView { Story = story }; v.Pen.K = Math.Max(.5f, _rxPixelsPerUnit); v.Pen.Draw = A3InkDraw(v);
            v.Root = BandBox(_box); v.Root.pickingMode = PickingMode.Position; v.Root.style.backgroundColor = new StyleColor(LabInk(0x08090b, .97f)); A3StoryBuild(v);
        }

        private Il2CppSystem.Action<MeshGenerationContext> A3InkDraw(A3StoryView v) => DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(new Action<MeshGenerationContext>(ctx =>
        {
            try { if (v.Canvas != null) PaintInk(ctx.painter2D, v.Ink, v.Pen.U); }   // called by the engine: never throws into it
            catch (Exception e) { if (!v.Failed) Plugin.L.LogWarning("[story] drawing: " + e.GetBaseException().Message); v.Failed = true; }
        }));

        // The picture behind a key of the card; null = none, the card draws without it.
        private ArtworkImage A3StoryArt(string key)
        {
            var art = Rx?.Doc?.Artwork; if (art == null || string.IsNullOrEmpty(key)) return null;
            if (key == "#me") return _model?.Artwork?.Crest ?? art.Crest;
            if (key == "#t") return Rx.Data.Division is { Length: > 0 } league ? art.TrophyOrDrawn(league) ?? art.Crest : art.Crest;
            if (!uint.TryParse(key.AsSpan(key[0] == 'f' ? 1 : 2), NumberStyles.None, CultureInfo.InvariantCulture, out uint id)) return null;
            if (key[0] != 'f') return art.ClubLogo(id);
            return art.Face(id) is { } face && !ReferenceEquals(face, art.Kit) ? face : null;
        }

        private void A3StoryBuild(A3StoryView v)
        {
            A3StoryClear(v); float w = _box.layout.width, h = _box.layout.height; if (!(w > 50f && h > 50f)) return;
            v.BoxW = w; v.BoxH = h; BandRect(v.Root, 0, 0, w, h); var before = _rxBinding; v.Bind = _rxBinding = new RxBindings();
            try
            {
                float px = 1f / v.Pen.K, bar = Math.Max(46f * px, h * .05f), side = Math.Max(20f * px, w * .025f), u = Math.Min((w - 2f * side) / RecapStory.Wide, (h - bar - 3f * side * .6f) / RecapStory.High), cw = RecapStory.Wide * u, ch = RecapStory.High * u, x = (w - cw) / 2f, y = Math.Max(side * .6f, (h - ch - bar - side * .6f) / 2f);
                v.Card = BandBox(v.Root); BandRect(v.Card, x, y, cw, ch); v.Card.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden); Round(v.Card, 18f * u); A3InkLayers(v, v.Card, RecapStory.Wide, RecapStory.High, u);
                var card = v.Story.Cards[v.At]; bool asks = card.Kind == "quiz" && v.Answer < 0; int last = v.Story.Cards.Length - 1;
                if (asks)
                    for (int i = 0; i < 3; i++) { int pick = i; var (ax, ay, aw, ah) = RecapStory.Answer(i); var hit = BandBox(v.Card); BandRect(hit, ax * u, ay * u, aw * u, ah * u); Round(hit, 20f * u); RxAction(hit, () => A3StoryAnswer(pick)); }
                float top = y + ch + side * .45f, size = Math.Max(13f * px, bar * .36f), left = x, right = x + cw;
                void Key(string text, Action click, bool onRight, bool lit = false)
                {
                    float wide = Math.Max(92f * px, (CastInk.Em(text) + 2.2f) * size); var key = BandBox(v.Root); BandRect(key, onRight ? right - wide : left, top, wide, bar); key.style.backgroundColor = new StyleColor(LabInk(lit ? 0xf4f5f7 : 0x24262c)); Round(key, 9f * px);
                    var word = BandLabel(key, LabInk(lit ? 0x121316 : 0xe9eaed)); word.text = text; word.style.fontSize = size; BandRect(word, 0, 0, wide, bar); RxAction(key, click); if (onRight) right -= wide + 10f * px; else left += wide + 10f * px;
                }
                if (v.At > 0) Key("‹ 앞 장", () => A3StoryGo(-1), false);
                if (v.At < last) Key(asks ? "정답 보기 ›" : "다음 장 ›", () => A3StoryGo(1), false, true); else Key("처음부터", () => A3StoryGo(-last), false);
                Key("닫기", A3StoryDrop, true); int room = RecapStory.Chapter(card); if (room >= 0) Key("방에서 자세히 보기", () => { A3StoryDrop(); if (room != _rxIndex) RxOpen(room); }, true);
            }
            finally { _rxBinding = before; }
            A3ArtWake(); v.Last = DateTime.UtcNow; v.Still = false; A3StoryDraw(v);
        }

        // canvas under pictures under words
        private void A3InkLayers(A3StoryView v, VisualElement host, float inkW, float inkH, float u)
        {
            v.Pen.U = u; v.Canvas = BandBox(host); BandRect(v.Canvas, 0, 0, inkW * u, inkH * u); v.Canvas.generateVisualContent = v.Pen.Draw;
            v.Shots = BandBox(host); BandRect(v.Shots, 0, 0, inkW * u, inkH * u); v.Pen.WordLayer = BandBox(host); BandRect(v.Pen.WordLayer, 0, 0, inkW * u, inkH * u);
        }

        private void A3StoryClear(A3StoryView v)
        {
            v.Bind?.Release(); v.Bind = null; if (v.Canvas != null) v.Canvas.generateVisualContent = null; v.Canvas = null;
            v.Pen.WordLayer = null; v.Pen.Labels.Clear(); v.Pen.Written.Clear(); v.Pen.WordsUp = 0; v.Pictures.Clear(); v.Root?.Clear();
        }

        private void A3StoryGo(int by)
        {
            if (_a3Story is not { } v) return; int next = Math.Clamp(v.At + by, 0, v.Story.Cards.Length - 1);
            if (next < v.At && v.Story.Cards[next].Kind == "quiz" || next == 0) v.Answer = -1;   // asked again on the way back
            v.At = next; v.T = 0; v.MoveOn = 0; A3StoryBuild(v);
        }
        private void A3StoryAnswer(int pick) { if (_a3Story is not { } v || v.Answer >= 0) return; v.Answer = pick; v.T = 9f; v.MoveOn = 1.6f; A3StoryBuild(v); }

        // Each frame while a story is open; once the card stands still nothing is written.
        private void A3StoryTick()
        {
            if (_a3Story is not { } v) return;
            if (v.Root.panel == null || !_open || v.Failed || LiveMatch.LiveNow) { A3StoryDrop(); return; }
            float w = _box.layout.width, h = _box.layout.height; if (w > 50f && h > 50f && (Math.Abs(w - v.BoxW) > 2f || Math.Abs(h - v.BoxH) > 2f)) { A3StoryBuild(v); return; }
            if (v.Still && v.MoveOn <= 0f) return;
            var now = DateTime.UtcNow; float step = (float)Math.Clamp((now - v.Last).TotalSeconds, 0, .1); v.Last = now;
            if (v.MoveOn > 0f && (v.MoveOn -= step) <= 0f) { A3StoryGo(1); return; }   // the answer was seen: on to the man himself
            if (v.Still) return;
            v.T += step; A3StoryDraw(v);
        }

        private void A3StoryDraw(A3StoryView v)
        {
            if (v.Canvas == null) return; v.Still = v.T >= RecapStory.Moves(v.Story.Cards[v.At]); v.Story.Draw(v.Ink, v.At, v.Still ? 99f : v.T, v.Answer); A3InkShow(v);
        }

        private void A3InkShow(A3StoryView v)
        {
            float u = v.Pen.U; var up = new HashSet<string>(StringComparer.Ordinal);
            foreach (var one in v.Ink.Pictures)
            {
                string name = one.Key; while (!up.Add(name)) name += "'";   // our crest can stand on a card twice
                if (!v.Pictures.TryGetValue(name, out var box))
                {
                    var made = A3StoryArt(one.Key) is { } art ? Picture(art, one.W * u, one.H * u, Math.Clamp((int)(Math.Max(one.W, one.H) * u * v.Pen.K), 64, 640), false) : null;
                    if (made != null) { made.style.position = new StyleEnum<Position>(Position.Absolute); v.Shots.Add(made); A3ArtWake(); }
                    v.Pictures[name] = box = made;
                }
                if (box == null) continue;
                BandRect(box, one.X * u, one.Y * u, one.W * u, one.H * u); box.style.opacity = new StyleFloat(one.A); SetScorerDisplay(box, true);
            }
            foreach (var (name, box) in v.Pictures) if (box != null && !up.Contains(name)) SetScorerDisplay(box, false);
            PlaceInkWords(v.Pen, v.Ink); v.Canvas.MarkDirtyRepaint();
        }

        private void A3StoryDrop() { if (_a3Story is { } v) { _a3Story = null; A3StoryClear(v); v.Root.RemoveFromHierarchy(); } }

        // ---- the story from FM's own numbers, when the page has sent none ----
        private RecapStory A3StoryOwn()
        {
            var d = Rx.Data; var cover = Rx.Cover; int pos = cover.Position ?? 0; var r = cover.Total; if (pos <= 0 || r == null) return null; int points = cover.Points ?? r.Points, pred = d.MediaPrediction ?? 0;
            var story = new RecapStory { Club = cover.Club ?? d.Club ?? "", Season = cover.Season ?? d.Season ?? "" }; if (Rx.Doc.Artwork != null) { var (cr, cg, cb) = Rx.Doc.Artwork.ClubColor; story.Paint(cr << 16 | cg << 8 | cb); }
            var fate = A3Fate(); var table = new A3Race(Rx).Table; var list = new List<RecapStory.Card>(); string wdl = $"{r.Won}승 {r.Drawn}무 {r.Lost}패"; uint Id(PlayerSeason p) => p?.PersonId ?? 0;
            list.Add(new RecapStory.Card { Kind = "cover", Fate = fate?.Kind ?? "", Title = fate != null ? new[] { fate.Word } : pred > pos ? new[] { pred + "위라던", "우리 팀" } : pred == pos ? new[] { "예상 그대로", pos + "위" } : new[] { story.Season, "우리 시즌" },
                Said = fate != null ? fate.Say : pred >= pos ? new[] { "언론은 " + pred + "위로 봤어요." } : new[] { r.Played + "경기, " + wdl } });
            bool line = A3EndSeries(out var games, out var places); var road = line && places != null ? places.Select(p => p ?? 0).ToArray() : Array.Empty<int>(); int low = road.Length > 0 ? road.Max() : 0;
            list.Add(new RecapStory.Card { Kind = "place", Go = "table", Place = pos, Said = new[] { "승점 " + points + "점", fate == null ? wdl : fate.Kind == "champ" ? "리그 우승" : fate.Word }, Places = road, Low = low > pos ? (Array.IndexOf(road, low), low) : null,
                Facts = new[] { (r.Won.ToString(), "승"), (r.Drawn.ToString(), "무"), (r.Lost.ToString(), "패") } });
            if (line && Rx.Flow.Months.Length > 4)
            {
                var m = Rx.Flow.Months.OrderByDescending(q => q.Points).First(); var own = games.Where(g => g.Date?.Month == m.Month && g.Date?.Year == m.Year).ToArray();
                if (m.Points > 5 && own.Length > 0) list.Add(new RecapStory.Card { Kind = "month", Go = "home", Title = new[] { m.Month + "월에만", m.Points + "점" }, Said = new[] { "승점을 가장 많이 얻은 달이에요" },
                    Lines = own.TakeLast(8).Select(g => new RecapStory.Line { Name = g.Opponent ?? "", Club = g.Opponent != null && ClubIdOf(d, g.Opponent.Trim()) is uint club ? club : 0, Score = g.GoalsFor + "-" + g.GoalsAgainst, Lost = g.Outcome == 'L' }).ToArray() });
            }
            if (line)
            {
                var what = A3WhatIfTable(table); var top = games.Select(g => (G: g, At: SeasonFate.Otherwise(what, g.Opponent, g.GoalsFor, g.GoalsAgainst))).Where(q => q.At > 0 && q.At != pos && q.G.Outcome != 'D').OrderByDescending(q => Math.Abs(q.At - pos) * 10 - Math.Abs(q.G.GoalsFor - q.G.GoalsAgainst) * 3).FirstOrDefault();
                if (top.G != null) { bool lost = top.G.Outcome == 'L'; list.Add(new RecapStory.Card { Kind = "turn", Go = "turn", Title = new[] { "순위를", "바꾼 경기" }, Under = top.G.Opponent, Foe = ClubIdOf(d, top.G.Opponent.Trim()) is uint foe ? foe : 0, Score = top.G.GoalsFor + "-" + top.G.GoalsAgainst, Day = top.G.Date?.ToString("M월 d일") ?? "", Ask = lost ? "이 경기를 이겼다면" : "이 경기에 졌다면", Place = top.At, Better = top.At < pos }); }
            }
            var squad = d.Players.Where(p => p != null && !p.LoanedOut && A3UsableName(p.Name)).ToArray(); var scorers = squad.Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).ToArray(); int all = squad.Sum(p => p.Goals);
            if (scorers.Length > 3 && all > 9) list.Add(new RecapStory.Card { Kind = "goals", Go = "players", N = all, Said = new[] { "모든 대회를 합친 골이에요" }, Men = scorers.Take(3).Select(p => new RecapStory.Man { Name = A3Last(p.Name), Id = Id(p), Goals = p.Goals }).ToArray(), Rest = $"나머지 {scorers.Length - 3}명이 {all - scorers.Take(3).Sum(p => p.Goals)}골" });
            var film = _a3FilmNext; string name = A3Awards().FirstOrDefault(a => a.Key == "mvp")?.Name; _a3FilmNext = film; var best = squad.FirstOrDefault(p => p.Name == name);
            if (best != null)
            {
                var others = new[] { scorers.FirstOrDefault(), squad.Where(p => p.Assists > 0).OrderByDescending(p => p.Assists).FirstOrDefault() }.Concat(squad.Where(RecapRcx.PlayerPage.Rated).OrderByDescending(p => p.AverageRating)).Where(p => p != null && p != best && p.Appearances >= Math.Max(5, r.Played / 4)).Distinct().Take(2).ToList();
                if (others.Count == 2)
                {
                    int right = (story.Season + best.Name).Aggregate(7, (v, c) => (v * 31 + c) % 9973) % 3; others.Insert(right, best); static string Say(PlayerSeason p) => p.Goals > 4 ? p.Goals + "골, " + p.Appearances + "경기" : p.Assists > 4 ? p.Assists + "도움, " + p.Appearances + "경기" : p.Appearances + "경기에 나온 선수";
                    list.Add(new RecapStory.Card { Kind = "quiz", Title = new[] { "올해의", "선수는?" }, Right = right, Men = others.Select(p => new RecapStory.Man { Name = A3Last(p.Name), Id = Id(p), Say = Say(p) }).ToArray() });
                }
                list.Add(new RecapStory.Card { Kind = "mvp", Go = "honours", Best = new RecapStory.Man { Name = A3Last(best.Name), Id = Id(best) }, N = best.Goals > 4 ? best.Goals : best.Assists > 4 ? best.Assists : best.Appearances,
                    Facts = new[] { (best.Appearances, "경기"), (best.Goals, "골"), (best.Assists, "도움") }.Where(q => q.Item1 > 0).Select(q => (q.Item1.ToString(), q.Item2)).Append((A3PlayerRate(best.AverageRating), "평점")).Where(q => !string.IsNullOrEmpty(q.Item1)).ToArray() });
            }
            list.Add(new RecapStory.Card { Kind = "end", Facts = new[] { (pos + "위", pred > 0 ? "예상 " + pred + "위" : "리그 순위"), (points + "점", wdl), (r.GoalsFor + "골", r.GoalsAgainst + "골을 내줬어요") }, Best = best == null ? null : new RecapStory.Man { Name = A3Last(best.Name), Id = Id(best) } });
            story.Cards = list.ToArray(); return story.Fix();
        }

        private static (string Team, int Points, int Diff, int For, bool Mine)[] A3WhatIfTable(RecapRcx.FlowStanding[] table) => table.Any(t => t.Record == null) ? null :
            table.Select(t => (t.Team, t.Points ?? t.Record.Points, t.Record.GoalsFor - t.Record.GoalsAgainst, t.Record.GoalsFor, t.IsOurs)).ToArray();

        // ---- a title, a promotion, a relegation ----
        private SeasonFate A3Fate()
        {
            if (!A3FunNow) return null; var d = Rx.Data; var table = new A3Race(Rx).Table; bool fated = d.TeamZones.Count > 0;   // over: a club without a fate of its own has none
            string Zone(RecapRcx.FlowStanding t) => fated ? t.Team != null && d.TeamZones.TryGetValue(t.Team, out var z) ? z : null : LeagueRules.Zone(d.Division, table.Length, t.Position);
            var blocks = Rx.Doc.Sections.SelectMany(s => s.Blocks).ToArray(); string line = blocks.OfType<CareerTimeline>().SelectMany(t => t.Seasons).FirstOrDefault(s => s.Season == d.Season && s.Club == d.Club)?.Outcome;
            bool won = blocks.OfType<CompetitionCard>().Any(c => c.Winner && c.Name != null && System.Text.RegularExpressions.Regex.IsMatch(c.Name, "플레이오프|play-?off", System.Text.RegularExpressions.RegexOptions.IgnoreCase));
            int?[] places = null; if (A3EndSeries(out _, out var road)) places = road;
            return SeasonFate.Of(Rx.Cover.Position ?? 0, Rx.Cover.Points ?? Rx.Cover.Total?.Points, table.Select(t => (t.Position, t.Points, Zone(t), t.IsOurs)).ToArray(), line, won, d.MediaPrediction, places);
        }

        private void A3FateFirst(VisualElement host)
        {
            if (LiveMatch.LiveNow || RxWidth < 760f || _rxPixelsPerUnit <= 0f) return;
            try
            {
                if (A3Fate() is not { } fate || Rx.Cover.Total is not { } r) return;
                float width = RxUnit(RxWidth), height = Math.Min(width * RecapStory.High / RecapStory.Wide, RxUnit(Math.Max(360f, RxHeight * .74f))), u = height / RecapStory.High; int points = Rx.Cover.Points ?? r.Points, pos = Rx.Cover.Position ?? 0; var table = new A3Race(Rx).Table;
                int? second = fate.Kind == "champ" && table.Length > 1 ? points - table[1].Points : null; int scored = table.Length > 5 && table.All(t => t.Record != null) ? 1 + table.Count(t => t.Record.GoalsFor > r.GoalsFor) : 0;
                var facts = new[] { (points + "점", second > 0 ? "2위보다 " + second + "점 위" : table.Length > 1 ? table.Length + "팀 중 " + pos + "위" : pos + "위"), (r.Won + "승", $"{r.Drawn}무 {r.Lost}패"), (r.GoalsFor + "골", scored > 0 ? "리그 득점 " + scored + "위" : r.GoalsAgainst + "골을 내줬어요") };
                var story = new RecapStory { Club = Rx.Cover.Club ?? "", Season = Rx.Cover.Season ?? "" }; if (Rx.Doc.Artwork != null) { var (cr, cg, cb) = Rx.Doc.Artwork.ClubColor; story.Paint(cr << 16 | cg << 8 | cb); }
                var v = new A3StoryView { Story = story }; v.Pen.K = Math.Max(.5f, _rxPixelsPerUnit); v.Pen.Draw = A3InkDraw(v);
                v.Card = new VisualElement { pickingMode = PickingMode.Ignore }; var s = v.Card.style; s.width = new StyleLength(width); s.height = new StyleLength(height); s.flexShrink = new StyleFloat(0f); s.marginTop = s.marginBottom = new StyleLength(RxUnit(RxGap)); s.position = new StyleEnum<Position>(Position.Relative); s.overflow = new StyleEnum<Overflow>(Overflow.Hidden); Round(v.Card, 16f * u);
                A3InkLayers(v, v.Card, width / u, RecapStory.High, u); story.First(v.Ink, width / u, fate, facts, A3StoryArt("#t") != null); A3InkShow(v); host.Add(v.Card);
                _rxBinding?.Paints.Add(v.Canvas); _rxBinding?.Roots.Add(v);
            }
            catch (Exception e) { Plugin.L.LogWarning("[story] first page: " + e.Message); }
        }
    }
}
