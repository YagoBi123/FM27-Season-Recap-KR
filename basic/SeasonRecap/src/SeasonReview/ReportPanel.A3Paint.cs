using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // recap-draw-v1 (jacob 12-23 "인게임 시즌결산도 다 그려넣으면 … 똑같이만들수있나?", card "둘 다 고를 수 있게"): chapter 1 of the
    // in-FM recap can be painted like the web pages, in the Yagobi app look or the clean white look, chosen in 보기 설정.
    // The page is one picture painted on a worker (BoardArt.Recap.cs, System only); FM's own photos and crests lie on top of it
    // where the picture leaves their places, and the two links become click areas. Any failure keeps the ordinary chapter.
    internal sealed partial class ReportPanel
    {
        private bool _a3PaintBroken;
        private int _a3Paint;   // 0 = the ordinary chapter, 1 = Yagobi app look, 2 = clean white look, 3 = 데이터 그래픽, 4 = 중계 그래픽; for this session, like 간격
        private static readonly string[] A3PaintNames = { "지금 모양", "야고비 앱", "깔끔 화이트", "데이터 그래픽", "중계 그래픽" };

        // recap-draw-v7: which painted look the pick means, and the page colour under the picture while it paints
        private BoardArt.PageLook A3PageLook => _a3Paint == 2 ? BoardArt.PageLook.Clean : _a3Paint == 3 ? BoardArt.PageLook.Graph : _a3Paint == 4 ? BoardArt.PageLook.Cast : BoardArt.PageLook.App;
        private static Color A3PageBack(BoardArt.PageLook look) =>
            look == BoardArt.PageLook.Clean ? Color.white : look == BoardArt.PageLook.Graph ? new Color(.082f, .051f, .122f) : look == BoardArt.PageLook.Cast ? new Color(.078f, .039f, .133f) : new Color(.047f, .078f, .075f);

        private sealed class A3PaintJob
        {
            internal Task<BoardArt> Letters;
            internal RxBindings Bind;   // click-late-v1: the chapter it was made in; its boxes are placed frames later, when _rxBinding is gone
            internal Task<(BoardArt.Picture Picture, List<BoardArt.Slot> Slots)> Job;
            internal BoardArt.PageOne Data;
            internal BoardArt.Page Page;      // recap-draw-v2: a recorded chapter (2–7) in place of page one
            internal BoardArt.GPage Graph;    // recap-draw-v9: chapter 1 or 2 laid out as the 데이터 그래픽 web page
            internal Action[] Actions = Array.Empty<Action>();   // click areas of a recorded chapter
            internal BoardArt.PageLook Look;
            internal VisualElement Image;
            internal Texture2D Texture;
            internal float Width, Scale;   // Width: style length of the page; Scale: screen pixels per page unit
            internal bool Done;
            internal DateTime HoldUntil;   // v18: a graph page waits for its first measure before it is painted
            // recap-draw-v8: a part of chapter 3 (name + what it says), cut to the boxes' width; its slots stay for a repaint-free reuse
            internal string Part, Key;
            internal List<BoardArt.Slot> Slots;
            internal Texture2D Old;   // the part's last picture, shown until the new one is painted
        }

        // recap-draw-v8: a chapter has one picture, or (chapter 3) a few small ones painted one after another; all go together.
        private readonly List<A3PaintJob> _a3Paints = new();
        private readonly List<A3PaintJob> _a3Keep = new();   // parts kept over a rebuild of the same chapter (a pick, a sort)

        /// <summary>recap-look-v1: the look picked for the first page colours every chapter, so no box is lost and
        /// nothing extra is drawn; 지금 모양 keeps the configured theme.</summary>
        private void A3LookPalette()
        {
            if (_a3Paint == 1) _palette = PanelPalette.RecapApp;
            else if (_a3Paint == 2) _palette = PanelPalette.RecapClean;
            else if (_a3Paint == 3) _palette = PanelPalette.RecapGraph;
            else if (_a3Paint == 4) _palette = PanelPalette.RecapCast;
        }

        private void A3PaintOptions(VisualElement page)
        {
            // look-top-v1: 결산 모양 moved to the top bar (A3LookKeys); only the picture size stays here
            if (_a3Paint != 0) A3GraphSizeOptions(page);   // v11
        }

        /// <summary>True when chapter 1 is painted (or being painted); false leaves the ordinary chapter to the caller.</summary>
        private bool A3Painted(VisualElement host)
        {
            A3DropPaint();
            if (_a3Paint == 0 || _a3PaintBroken || _a3Mid || LiveMatch.LiveNow || RxWidth < 900f || _rxPixelsPerUnit <= 0f) return false;
            BoardArt.PageOne data;
            try { data = A3PaintData(); }
            catch (Exception e) { Plugin.L.LogWarning("[recap-draw] data: " + e.Message); return false; }
            if (data == null) return false;
            var look = A3PageLook;
            float width = RxUnit(RxWidth), scale = Mathf.Clamp(width * _rxPixelsPerUnit / 1600f, .6f, 2.4f);
            var image = new VisualElement { pickingMode = PickingMode.Ignore };
            image.style.width = new StyleLength(width);
            image.style.height = new StyleLength(width * BoardArt.PageHeight(look) / 1600f);
            image.style.flexShrink = new StyleFloat(0f);
            image.style.position = new StyleEnum<Position>(Position.Relative);
            image.style.backgroundColor = new StyleColor(A3PageBack(look));
            host.Add(image);
            _a3Paints.Add(new A3PaintJob { Bind = _rxBinding, Letters = ArtLetters(), Data = data, Look = look, Image = image, Width = width, Scale = scale });
            return true;
        }

        // Called each frame while the recap is open; costs nothing once the page is up.
        private bool A3PaintBusy => _a3Paints.Count > 0 || _a3Keep.Count > 0 || _a3Story != null;

        private void A3PaintTick()
        {
            A3FilmTick();   // mvp-clip-v1
            A3StoryTick();   // season-story-v1
            if (_a3Keep.Count > 0) A3KeepFlush();   // parts the rebuilt chapter did not take back
            if (_a3Paints.Count == 0) return;
            foreach (var j in _a3Paints) if (j.Image.panel == null) { A3DropPaint(); return; }   // another chapter or pane: the pictures go
            // v12 (PC 19b77dff: chapter 3's best-XI cards came back as faces only): a shown picture whose texture is gone is painted again
            foreach (var j in _a3Paints)
                if (j.Done && j.Texture == null)
                {
                    Plugin.L.LogInfo("[recap-draw] picture lost, painting again: " + (j.Part ?? "page"));
                    j.Image.Clear(); j.Done = false; j.Job = null; j.Slots = null;
                    j.Image.style.backgroundImage = StyleKeyword.None;
                    j.Image.style.backgroundColor = new StyleColor(A3PageBack(j.Look));
                }
            A3PaintJob p = null;
            foreach (var j in _a3Paints) if (!j.Done) { p = j; break; }   // one worker at a time
            if (p == null) return;
            if (p.Job == null && p.HoldUntil > DateTime.UtcNow) return;   // v18
            if (p.Job == null)
            {
                if (!p.Letters.IsCompleted) return;
                if (!p.Letters.IsCompletedSuccessfully) { A3PaintFailed(p.Letters.Exception?.GetBaseException().Message ?? "no letters"); return; }
                var art = p.Letters.Result; var data = p.Data; var page = p.Page; var graph = p.Graph; var look = p.Look; float scale = p.Scale; bool part = p.Part != null && p.Graph == null;   // v10: a graph page is never cropped
                p.Job = Task.Run(() =>   // System only on this worker
                {
                    var slots = new List<BoardArt.Slot>();
                    var picture = graph != null ? art.DrawGraph(graph, scale, slots) : page != null ? art.DrawPage(page, look, scale, slots) : art.DrawPageOne(data, look, scale, slots, out _);
                    if (part)
                    {
                        picture = BoardArt.CropSides(picture, (int)Math.Round(24f * scale), (int)Math.Round(1552f * scale));
                        foreach (var slot in slots) slot.X -= 24f;
                    }
                    return (BoardArt.Lay(picture), slots);
                });
                return;
            }
            if (!p.Job.IsCompleted) return;
            if (!p.Job.IsCompletedSuccessfully) { A3PaintFailed(p.Job.Exception?.GetBaseException().Message ?? "painting stopped"); return; }
            p.Done = true;
            var made = p.Job.Result;
            p.Texture = ArtTexture(made.Picture);
            SetPicture(p.Image, p.Texture);
            if (p.Old != null) DropBandTexture(ref p.Old);
            p.Slots = made.Slots;
            A3PaintSlots(p);
        }

        private void A3PaintSlots(A3PaintJob p)
        {
            float k = p.Width / (p.Graph != null ? p.Graph.Width : p.Part != null ? 1552f : 1600f);   // v10: chapter 3's app-layout picture is a kept part 1600 wide
            // click-late-v1 (PC 12-27: the MVP film, 전체 보기 and row clicks of a painted chapter did nothing the first time)
            var before = _rxBinding;
            _rxBinding = before ?? p.Bind;
            try { foreach (var slot in p.Slots) A3PaintSlot(p.Image, slot, k, p); }
            finally { _rxBinding = before; }
        }

        private void A3PaintSlot(VisualElement image, BoardArt.Slot slot, float k, A3PaintJob job)
        {
            var box = new VisualElement();
            box.style.position = new StyleEnum<Position>(Position.Absolute);
            box.style.left = new StyleLength(slot.X * k);
            box.style.top = new StyleLength(slot.Y * k);
            box.style.width = new StyleLength(slot.W * k);
            box.style.height = new StyleLength(slot.H * k);
            box.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
            image.Add(box);
            float side = slot.W * k * _rxLayoutScale;   // A3PlayerFace and A3Badge take design units
            switch (slot.Kind)
            {
                case "face":
                {
                    var player = Rx.Data.Players.FirstOrDefault(x => x != null && string.Equals(x.Name, slot.Id, StringComparison.Ordinal));
                    box.pickingMode = PickingMode.Ignore;
                    if (player == null || Rx.Doc.Artwork?.Face(player.PersonId) is not { } face || face == Rx.Doc.Artwork.Kit) { box.RemoveFromHierarchy(); return; }
                    var picture = Picture(face, slot.W * k, slot.H * k);
                    if (picture == null) { box.RemoveFromHierarchy(); return; }
                    box.style.borderTopLeftRadius = box.style.borderTopRightRadius = box.style.borderBottomLeftRadius =
                        box.style.borderBottomRightRadius = new StyleLength(slot.W * k / 2f);
                    box.Add(picture);
                    return;
                }
                case "crest":
                    box.pickingMode = PickingMode.Ignore;
                    bool ours = string.Equals(slot.Id, Rx.Cover.Club, StringComparison.OrdinalIgnoreCase);
                    if (ours) { A3Badge(box, slot.Id, side); return; }
                    // v12: another club's logo from the save's logo pack (the same one the league table rows use); none → the drawn initial
                    if (A3ClubLogo(slot.Id) is { } logo && Picture(logo, slot.W * k, slot.H * k) is { } logoPic) { box.Add(logoPic); return; }
                    box.RemoveFromHierarchy();
                    return;
                case "card": case "cup": case "clublogo": case "cut": case "cutdim":   // cast-look-v1
                    box.pickingMode = PickingMode.Ignore;
                    if (!A3AirSlot(box, slot, k)) box.RemoveFromHierarchy();
                    return;
                case "shot":   // mid-look-v1: the goal picture of the half-season's one match, cut to the box from its middle
                {
                    box.pickingMode = PickingMode.Ignore;
                    float round = 14f * k; box.style.borderTopLeftRadius = box.style.borderTopRightRadius = box.style.borderBottomLeftRadius = box.style.borderBottomRightRadius = new StyleLength(round);
                    if (A3Shot(slot.Id) is { } shot && Picture(shot, slot.W * k, slot.H * k, Math.Clamp((int)(slot.W * k * _rxPixelsPerUnit), 256, 1280), true) is { } goal) box.Add(goal); else box.RemoveFromHierarchy();
                    return;
                }
                case "act":   // recap-draw-v2: 전체 보기 and row clicks of a recorded chapter
                {
                    var acts = job.Actions;
                    if (acts != null && int.TryParse(slot.Id, out int at) && at >= 0 && at < acts.Length) { var act = acts[at]; RxAction(box, act); }
                    else box.RemoveFromHierarchy();
                    return;
                }
                case "trophy":   // recap-draw-v4: the shelf's pictures
                {
                    box.pickingMode = PickingMode.Ignore;
                    box.style.overflow = new StyleEnum<Overflow>(Overflow.Visible);
                    if (Rx.Doc.Artwork?.Trophy(slot.Id) is { } art && TrophyDisplay(art, slot.W * k, slot.H * k) is { } shown) box.Add(shown);
                    else box.RemoveFromHierarchy();
                    return;
                }
                case "award":   // award-show-v1: the trophies of the player awards
                {
                    box.pickingMode = PickingMode.Ignore;
                    if (A3Trophy(slot.Id) is { } cup && Picture(cup, slot.W * k, slot.H * k, 512, false) is { } stands) box.Add(stands);
                    else box.RemoveFromHierarchy();
                    return;
                }
                case "film": A3FilmSlot(box, slot, k); return;   // mvp-clip-v1
                case "go":
                    if (int.TryParse(slot.Id, out int chapter)) RxAction(box, () => RxOpen(chapter));
                    return;
                default:
                    box.RemoveFromHierarchy();
                    return;
            }
        }

        private void A3PaintFailed(string why)
        {
            Plugin.L.LogWarning("[recap-draw] off, the ordinary chapter stays: " + why);
            _a3PaintBroken = true;   // only the painted first page stops; the colours of the look stay
            A3DropPaint();
            RxQueue(A3Reflow);
        }

        /// <summary>Lets the chapter's pictures go. keep: a painted part of chapter 3 waits for the rebuild (a pick or a sort
        /// redraws the chapter); what the rebuild does not take back goes at the next frame.</summary>
        private void A3DropPaint(bool keep = false)
        {
            A3DropFilm();
            foreach (var p in _a3Paints)
            {
                if (p.Old != null) DropBandTexture(ref p.Old);
                if (keep && p.Part != null && p.Done && p.Texture != null && p.Slots != null) { _a3Keep.Add(p); continue; }
                if (p.Texture != null && !A3Shares(p)) DropBandTexture(ref p.Texture);
                p.Texture = null;
            }
            _a3Paints.Clear();
            if (!keep) A3KeepFlush();
        }

        private void A3KeepFlush()
        {
            var keep = _a3Keep.ToArray();
            _a3Keep.Clear();
            foreach (var p in keep) { if (p.Texture != null && !A3Shares(p)) DropBandTexture(ref p.Texture); p.Texture = null; }
        }

        // v12: a kept part's texture can be the one a newer job took back; that texture must not be destroyed with the old job
        private bool A3Shares(A3PaintJob p) =>
            _a3Paints.Any(j => j != p && ReferenceEquals(j.Texture, p.Texture)) || _a3Keep.Any(j => j != p && ReferenceEquals(j.Texture, p.Texture));

        // ---- what the page says: the same sources as the ordinary chapter ----

        private BoardArt.PageOne A3PaintData()
        {
            var v = Rx.Cover; var d = Rx.Data; var r = v.Total;
            if (r == null || r.Played <= 0 || v.Position is not int position) return null;
            var race = new A3Race(Rx);
            var games = Rx.Flow.Matches;
            bool line = games.Length == r.Played && games.All(m => m.Date.HasValue);
            int left = A3LeagueLeft(race);   // v14
            int points = v.Points ?? r.Points;
            float perGame = (float)points / r.Played;
            string Num(double x) => x.ToString("0.00", CultureInfo.InvariantCulture);
            string Signed(int x) => x > 0 ? "+" + x : x < 0 ? "−" + -x : "0";
            var p = new BoardArt.PageOne
            {
                Club = v.Club, Season = v.Season ?? d.Season, League = v.League, Date = d.Date?.ToString("yyyy.MM.dd"),
                Stage = v.Final ? "확정 결산" : d.SeasonComplete && A3LeagueOver ? "시즌 종료" : A3LeagueOver ? "리그 종료" : "중간 결산",
                Position = position, Teams = d.LeagueSize is int size && size > 0 ? size : race.Table.Length, Points = points,
                Won = r.Won, Drawn = r.Drawn, Lost = r.Lost, GoalsFor = r.GoalsFor, GoalsAgainst = r.GoalsAgainst,
                Left = left, Predicted = d.MediaPrediction ?? 0,
                Form = line ? string.Concat(games.Select(m => m.Outcome)) : "",
                PerGame = perGame, Expected = (int)Math.Round(points + perGame * left), MaxPoints = points + 3 * left,
                Chrome = false
            };
            p.Headline = A3LgKnown(v.Hero) ? v.Hero : A3Headline(0)?.Headline;
            p.LeftHome = race.Remaining.Count(m => m.Home); p.LeftAway = race.Remaining.Length - p.LeftHome;
            p.Lead = p.Predicted > 0 && p.Predicted != position ? $"언론은 {p.Predicted}위라 했을 때." : A3Headline(0)?.Headline;
            var peer = race.Peer;
            p.Sub = (peer != null ? $"{peer.Position}위 {peer.Team}와 {Math.Abs(race.Target.Gap)}점 차. " : "") + (left > 0 ? $"남은 경기는 {left}번이에요." : "");
            if (games.Length > 0 && games[0].Date is DateTime first && games[^1].Date is DateTime last)
                p.Span = $"{first.Month}월의 첫 휘슬부터 {last.Month}월까지.";

            // around us, the race, the pair we chase
            int at = Array.FindIndex(race.Table, t => t.IsOurs);
            if (race.CompleteTable && at >= 0)
            {
                int from = Math.Max(0, Math.Min(race.Table.Length - 9, at - 4));
                var rows = race.Table.Skip(from).Take(9).ToArray();
                p.Around = rows.Select(t => new[] { t.Position.ToString(), t.Team, t.Record?.Played.ToString(), t.Record?.Won.ToString(),
                    t.Record?.Drawn.ToString(), t.Record?.Lost.ToString(), t.Points?.ToString(),
                    t.Points is int pts ? Signed(pts - points) : "" }).ToArray();
                p.AroundMine = Array.FindIndex(rows, t => t.IsOurs);
                var race3 = new List<(string, string, int)>();
                foreach (var t in race.Table.Where(t => !t.IsOurs && t.Points.HasValue && Math.Abs(t.Position - position) <= 2).Take(2))
                {
                    int gap = t.Points.Value - points;
                    race3.Add(($"{t.Position}위 {t.Team}", gap > 0 ? gap + "점 앞" : gap < 0 ? -gap + "점 뒤" : "같은 승점", gap > 0 ? -1 : gap < 0 ? 1 : 0));
                }
                if (peer != null && peer.Points is int pp && race3.All(x => !x.Item1.StartsWith(peer.Position + "위", StringComparison.Ordinal)))
                {
                    int gap = pp - points;
                    race3.Add(($"{peer.Position}위 {peer.Team} · {race.Target.Name}", gap > 0 ? gap + "점 앞" : gap < 0 ? -gap + "점 뒤" : "같은 승점", gap > 0 ? -1 : gap < 0 ? 1 : 0));
                }
                p.Race = race3.ToArray();
            }
            if (peer != null)
            {
                p.RelTitle = race.Target.Name; p.RelLine = race.Gap;
                p.Pair = new[] { new[] { position + "위", v.Club, r.Played + "경기", points + "점" },
                    new[] { peer.Position + "위", peer.Team, (peer.Record?.Played ?? 0) + "경기", (peer.Points ?? 0) + "점" } };
            }
            if (race.Average != null) p.RelAvg = race.AverageLabel + " " + race.Average + (race.Tough != null ? " · 6위 이내 " + race.Tough : "");

            // the last league games and the months
            if (line) p.Recent = games.TakeLast(Math.Min(14, games.Length)).Select(m => m.Outcome + " " + m.GoalsFor + "-" + m.GoalsAgainst).ToArray();
            p.Months = Rx.Flow.Months.Select(m => (m.Month + "월", m.Points)).ToArray();

            // safety: the most the relegation places can still reach
            int down = race.Bands.Relegation;
            if (race.CompleteTable && down > 1 && race.Left is int l2 && position < down)
            {
                int total = r.Played + l2;
                var below = race.Table.Where(t => t.Position >= down && t.Points.HasValue && t.Record?.Played > 0 && t.Record.Played <= total).OrderBy(t => t.Position).ToArray();
                if (below.Length > 0)
                {
                    int Ceiling(RecapRcx.FlowStanding t) => t.Points.Value + 3 * (total - t.Record.Played);
                    int need = below.Max(Ceiling) + 1 - points;
                    p.SafetyHead = need <= 0 ? "잔류 확정" : need > 3 * l2 ? "남은 경기로는 확정 못 함" : need + "점 더 (" + (int)Math.Ceiling(need / 3.0) + "승이면 확정)";
                    p.Safety = below.Select(t => new[] { t.Position + "위 " + t.Team, t.Points.ToString(), Ceiling(t).ToString() }).ToArray();
                }
            }

            // by opponent rank, the same thirds as the ordinary page
            if (race.CompleteTable && games.Length >= 6)
            {
                int teams = race.Table.Length; var tier = new int[3, 6];
                foreach (var m in games)
                {
                    if (!race.Opponents.TryGetValue(m.Opponent, out var t)) continue;
                    int k = A3Story.Tier(t.Position, teams); if (k < 0) continue;
                    tier[k, 0]++; tier[k, 4] += m.GoalsFor; tier[k, 5] += m.GoalsAgainst;
                    tier[k, m.Outcome == 'W' ? 1 : m.Outcome == 'D' ? 2 : 3]++;
                }
                p.Tiers = Enumerable.Range(0, 3).Where(k => tier[k, 0] > 0).Select(k => new[] { A3Story.TierName(k, teams), tier[k, 0].ToString(),
                    tier[k, 1].ToString(), tier[k, 2].ToString(), tier[k, 3].ToString(), tier[k, 4].ToString(), tier[k, 5].ToString(),
                    Num((3.0 * tier[k, 1] + tier[k, 2]) / tier[k, 0]) }).ToArray();
            }
            p.HomeAway = new[] { ("홈", v.Home), ("원정", v.Away) }.Where(x => x.Item2?.Played > 0).Select(x => (x.Item1,
                $"{x.Item2.Won}승 {x.Item2.Drawn}무 {x.Item2.Lost}패", x.Item2.GoalsFor, x.Item2.GoalsAgainst, x.Item2.Points,
                (float)x.Item2.Points / x.Item2.Played)).ToArray();
            p.Next = race.Remaining.Take(3).Select(m =>
            {
                race.Opponents.TryGetValue(m.Opponent, out var t);
                return (m.Date?.ToString("MM.dd") ?? "", m.Opponent, RxFlowVenue(m), t != null ? t.Position + "위" : "", t?.Points is int pts ? pts + "점" : "");
            }).ToArray();

            // board, report card, moments, competitions
            var goal = d.Unavailable.Contains("objectives") ? null :
                d.Objectives.Where(o => o != null && A3LgKnown(o.Name)).OrderByDescending(o => o.Competition == d.Division).FirstOrDefault();
            p.Board = goal?.Name; p.BoardLine = A3LgKnown(goal?.BoardView) ? "이사회: " + goal.BoardView : "";
            var report = new List<string[]>();
            if (A3LgKnown(goal?.BoardView)) report.Add(new[] { "이사회", goal.BoardView, "목표 · " + goal.Name });
            if (race.CompleteTable)
            {
                int scored = 1 + race.Table.Count(t => !t.IsOurs && t.Record?.GoalsFor > r.GoalsFor);
                int let = 1 + race.Table.Count(t => !t.IsOurs && t.Record != null && t.Record.Played > 0 && t.Record.GoalsAgainst < r.GoalsAgainst);
                report.Add(new[] { "공격", "득점 " + scored + "위", "경기당 " + Num((double)r.GoalsFor / r.Played) + "골" });
                report.Add(new[] { "수비", "실점 " + let + "위", "경기당 " + Num((double)r.GoalsAgainst / r.Played) + "실점" });
            }
            if (p.Predicted > 0) report.Add(new[] { "기대 대비", p.Predicted >= position ? "▲" + (p.Predicted - position) : "▼" + (position - p.Predicted), $"예상 {p.Predicted}위 → {position}위" });
            if (v.Home?.Played > 0 && v.Away?.Played > 0) report.Add(new[] { "홈 / 원정", v.Home.Points + " / " + v.Away.Points + "점", "경기당 " + Num((double)v.Home.Points / v.Home.Played) + " / " + Num((double)v.Away.Points / v.Away.Played) });
            p.Report = report.ToArray();
            var played = d.Unavailable.Contains("matches") ? Array.Empty<MatchResult>() :
                d.Matches.Where(m => m != null && !m.Friendly && m.Date.HasValue && (!d.Date.HasValue || m.Date.Value.Date <= d.Date.Value.Date))
                    .OrderBy(m => m.Date).ToArray();
            p.Moments = A3PaintMoments(played);
            p.CleanSheets = games.Count(m => m.GoalsAgainst == 0);
            int run = 0; foreach (var m in games) { run = m.Outcome == 'W' ? run + 1 : 0; p.BestRun = Math.Max(p.BestRun, run); }
            p.Cups = played.GroupBy(m => m.League ? v.League ?? m.Competition : m.Competition)
                .Where(g => A3LgKnown(g.Key)).OrderByDescending(g => g.Any(m => m.League)).ThenByDescending(g => g.Count()).Take(5)
                .Select(g => new[] { g.Key, g.Count().ToString(), g.Count(m => m.Outcome == 'W').ToString(), g.Count(m => m.Outcome == 'D').ToString(),
                    g.Count(m => m.Outcome == 'L').ToString(), g.Count(m => m.GoalsAgainst == 0).ToString() }).ToList()
                .Concat(played.Length > 0 ? new[] { new[] { "무득점", played.Count(m => m.GoalsFor == 0) + "경기", "", "", "", "" } } : Array.Empty<string[]>()).ToArray();

            // people: scorers, makers, grades
            var leaders = A3Scoring();
            if (leaders != null)
            {
                string Rate(PlayerSeason x) => x.AverageRating is > 0 and <= 10 ? " · 평점 " + Num(x.AverageRating) : "";
                p.Scorers = leaders.Scorers.Select(x => (x.Name, x.Goals)).ToArray();
                p.ScorerLines = leaders.Scorers.Select(x => (x.Name, x.Appearances + "경기" + (x.Assists > 0 ? " · " + x.Assists + "도움" : "") + Rate(x))).ToArray();
                p.Makers = leaders.Helpers.Select(x => (x.Name, x.Assists)).ToArray();
                p.MakerLines = leaders.Helpers.Select(x => (x.Name, x.Appearances + "경기" + (x.Goals > 0 ? " · " + x.Goals + "골" : "") + Rate(x))).ToArray();
                p.Medals = leaders.Medals;
                p.TopScorer = leaders.Scorers.FirstOrDefault()?.Name;
            }
            var review = A3Evaluation;
            if (review != null)
                p.Grades = review.Leaders.Take(3).Select(x => new[] { x.Name, x.Grade ?? "", A3MeritScore(x) + "점",
                    string.Join(" · ", new[] { x.Goals > 0 ? x.Goals + "골" : null, x.Assists > 0 ? x.Assists + "도움" : null,
                        x.Rating is > 0 and <= 10 ? "평점 " + Num(x.Rating.Value) : null }.Where(s => s != null)) }).ToArray();
            var people = new List<(string, string, string)>();
            void Person(string name, string lineText, string big) { if (A3LgKnown(name) && people.All(x => x.Item1 != name)) people.Add((name, lineText, big)); }
            if (p.Grades.Length > 0) Person(p.Grades[0][0], "시즌 최고 등급", p.Grades[0][1] + " " + p.Grades[0][2]);
            if (p.Scorers.Length > 0) Person(p.Scorers[0].Name, p.ScorerLines[0].Line, p.Scorers[0].Goals + "골");
            if (p.Makers.Length > 0) Person(p.Makers[0].Name, p.MakerLines[0].Line, p.Makers[0].Assists + "도움");
            for (int i = 1; i < p.Grades.Length; i++) Person(p.Grades[i][0], p.Grades[i][3], p.Grades[i][1] + " " + p.Grades[i][2]);
            if (p.Scorers.Length > 1) Person(p.Scorers[1].Name, p.ScorerLines[1].Line, p.Scorers[1].Goals + "골");
            var five = people.Take(5).ToList();
            if (five.Count > 2) { var best = five[0]; five.RemoveAt(0); five.Insert(five.Count / 2, best); }   // the best stands in the middle
            p.People = five.ToArray();
            return p;
        }

        private static string[][] A3PaintMoments(MatchResult[] played)
        {
            if (played.Length == 0) return Array.Empty<string[]>();
            var rows = new List<string[]>();
            string Where(MatchResult m) => (m.Date?.ToString("MM.dd") ?? "") + " " + m.Opponent + " " + (m.Home ? "홈" : "원정");
            var win = played.Where(m => m.Outcome == 'W').OrderByDescending(m => m.GoalsFor - m.GoalsAgainst).ThenByDescending(m => m.GoalsFor).FirstOrDefault();
            if (win != null) rows.Add(new[] { "최다 점수 차 승리", win.GoalsFor + " – " + win.GoalsAgainst, Where(win) });
            var loss = played.Where(m => m.Outcome == 'L').OrderByDescending(m => m.GoalsAgainst - m.GoalsFor).ThenByDescending(m => m.GoalsAgainst).FirstOrDefault();
            if (loss != null) rows.Add(new[] { "최다 점수 차 패배", loss.GoalsFor + " – " + loss.GoalsAgainst, Where(loss) });
            int wins = 0, unbeaten = 0, w = 0, u = 0;
            foreach (var m in played) { w = m.Outcome == 'W' ? w + 1 : 0; u = m.Outcome != 'L' ? u + 1 : 0; wins = Math.Max(wins, w); unbeaten = Math.Max(unbeaten, u); }
            rows.Add(new[] { "최다 연승", wins + "경기", "" });
            rows.Add(new[] { "최장 무패", unbeaten + "경기", "" });
            rows.Add(new[] { "무실점", played.Count(m => m.GoalsAgainst == 0) + "경기", "모든 대회 " + played.Length + "경기" });
            return rows.ToArray();
        }
    }
}
