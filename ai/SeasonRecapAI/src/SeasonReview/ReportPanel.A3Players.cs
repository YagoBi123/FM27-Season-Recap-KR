using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // Only the visible slice asks the existing viewport decoder for artwork. A portrait
        // is shared by the grid, shirt and profile through Picture's per-panel texture cache.
        private void A3PlayerFace(VisualElement line, PlayerSeason player, float side = 24f,
            ArtworkImage portrait = null, string number = null, string name = null)
        {
            var art = Rx.Doc.Artwork;
            if (player != null)
            {
                name = player.Name;
                portrait ??= art?.Face(player.PersonId);
                if (player == Rx.Players.Mvp && art?.MvpPortrait != null && (portrait == null || portrait == art.Kit))
                    portrait = art.MvpPortrait;
                if (player.SquadNumber > 0) number = player.SquadNumber.Value.ToString();
            }
            if (_a3Rec?.Probe is { } probe)   // recap-draw-v4: a row's face, recorded (the picture goes on as a slot)
            {
                probe.Face = player?.Name ?? (A3UsableName(name) ? name : null);
                probe.Tag = int.TryParse(number, out int shirt) && shirt > 0 ? shirt.ToString() : A3UsableName(name) ? StringInfo.GetNextTextElement(name.Trim()) : null;
                return;
            }
            float pixels = RxUnit(side);
            var image = portrait == null || portrait == art?.Kit ? null : Picture(portrait, pixels, pixels);
            if (image != null)
            {
                image.style.marginRight = new StyleLength(RxUnit(4f));
                line.Add(image);
                return;
            }
            var tag = RxLabel(line, int.TryParse(number, out int n) && n > 0 ? n.ToString() :
                A3UsableName(name) ? StringInfo.GetNextTextElement(name.Trim()) : "",
                side >= 48 ? 24f : 14f, TextColor, true, 0f);
            RxFixed(tag, side);
            tag.style.height = new StyleLength(pixels);
            tag.style.backgroundColor = new StyleColor(RxSurface.HeadRowBg);
            tag.style.marginRight = new StyleLength(RxUnit(4f));
            if (_right) tag.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            Round(tag, pixels * .5f);
        }

        private static bool A3UsableName(string text) => A3Layout.Known(text);

        private static string A3PlayerRate(double? value) => value is > 0 and <= 10 ?
            value.Value.ToString("0.00", CultureInfo.InvariantCulture) : null;

        private static string A3Amount(double? amount)
        {
            if (amount is not double n || !double.IsFinite(n)) return null;
            double size = Math.Abs(n);
            return size >= 100000000 ? (n / 100000000).ToString("0.##") + "억" :
                size >= 10000 ? (n / 10000).ToString("0.###") + "만" : n.ToString("#,0.##");
        }

        // recap-a3-fit3 (PC check faa9c578: '1394.93…', £ and 원 mixed): every pounds amount is shown in the
        // money FM shows (its own rate, read once on the main thread from FM's text for £1,000,000), short:
        // "251억 원" / "£13.9M". Unknown rate: pounds, never a guessed rate.
        private double _a3Rate;
        private string _a3Unit;
        private void A3MoneyInit()
        {
            if (_a3Unit != null) return;
            double rate = 1;
            string unit = "£";
            try
            {
                string text = SeasonController.Money(1_000_000);
                if (A3Layout.Known(text) && !text.StartsWith("£", StringComparison.Ordinal) &&
                    SeasonDataBuilder.ShownMoney(text) is double shown && shown > 0 && double.IsFinite(shown))
                {
                    rate = shown / 1_000_000;
                    unit = text.Contains("원") ? "원" : text.TrimStart()[..1];
                }
                else if (!A3Layout.Known(text) || !text.StartsWith("£", StringComparison.Ordinal) ||
                    text.Contains(",")) { _a3Rate = 1; _a3Unit = null; return; }
            }
            catch (Exception) { _a3Rate = 1; _a3Unit = null; return; }
            _a3Rate = rate;
            _a3Unit = unit;
        }

        private string A3MoneyUnit
        {
            get { A3MoneyInit(); return (_a3Unit ?? "£") switch { "원" => "원", "£" => "파운드", "€" => "유로", "$" => "달러", var u => u }; }
        }

        private string A3Money(double? pounds) => pounds is double p && double.IsFinite(p) ? A3Shown(p * A3MoneyRate()) : null;

        private double A3MoneyRate()
        {
            A3MoneyInit();
            return _a3Rate > 0 ? _a3Rate : 1;
        }

        // An amount already in FM's display money.
        private string A3Shown(double? amount)
        {
            if (amount is not double n || !double.IsFinite(n)) return null;
            A3MoneyInit();
            double size = Math.Abs(n);
            string unit = _a3Unit ?? "£";
            if (unit == "원")
                return (size >= 1e8 ? (n / 1e8).ToString(size >= 1e10 ? "#,0" : "0.#") + "억" :
                    size >= 1e4 ? (n / 1e4).ToString("#,0") + "만" : n.ToString("#,0")) + " 원";
            return unit + (size >= 1e6 ? (n / 1e6).ToString("0.#") + "M" : size >= 1e3 ? (n / 1e3).ToString("0") + "K" : n.ToString("0"));
        }

        private string A3Wage(PlayerSeason p) =>
            p?.WeeklyWage is double w ? p.WageShown ? A3Shown(w) : A3Money(w) : null;

        private double? A3WageValue(PlayerSeason p) =>
            p?.WeeklyWage is double w ? p.WageShown ? w : w * A3MoneyRate() : null;

        private static string A3Range(string low, string high)
        {
            static string Short(string s) => s.Trim().EndsWith(" 원", StringComparison.Ordinal) ? s.Trim()[..^2] : s.Trim();
            if (!A3UsableName(low)) return A3UsableName(high) ? high : null;
            return !A3UsableName(high) || low == high ? low : Short(low) + "~" + Short(high);
        }

        private enum A3RosterKey { Apps, Points, PerGame, Rating, Score, Grade }
        private A3RosterKey _a3RosterKey;
        private bool _a3Ascending;
        private int _a3FirstPlayer, _a3FirstDeal;

        private void A3PageKeys(VisualElement row, int start, int count, int size, Action<int> jump)
        {
            if (count <= size) return;
            if (start > 0)
                RxButton(row, "이전", () => { jump(Math.Max(0, start - size)); RxRefresh(); });
            RxLabel(row, $"{start + 1}~{Math.Min(count, start + size)} / {count}", 14f, DimColor, false, 0f, true);
            if (start + size < count)
                RxButton(row, "다음", () => { jump(start + size); RxRefresh(); });
        }

        private void A3Players(VisualElement host)
        {
            var review = A3Evaluation;
            if (review == null)
            {
                RxLabel(host, "경기가 끝난 뒤 선수 기록을 다시 열어 주세요.", 16f, DimColor, false, 0f);
                return;
            }
            var data = Rx.Data;
            var squad = data.Unavailable.Contains("players") ? Array.Empty<PlayerSeason>() :
                data.Players.Where(p => p != null && A3UsableName(p.Name)).ToArray();
            var active = review.Squad; // include the bench, even when minutes are zero
            Action<VisualElement> grades = tile => A3GradeCounts(tile, review);
            if (active.Count != 0)
            {
                var scorer = active.OrderByDescending(p => p.Goals).ThenByDescending(p => p.Assists).First();
                var creator = active.OrderByDescending(p => p.Assists).ThenByDescending(p => p.Goals).First();
                if (_rcxPlayer == null || !active.Contains(_rcxPlayer))
                {
                    _rcxPlayer = scorer.Goals > 0 ? scorer : active.OrderByDescending(p => p.Appearances).First();
                    _a3FirstPlayer = 0;
                }
                var p = _rcxPlayer;
                string hint = p.Name;
                // PreviousPlayers holds final reports only. Never compare a partial season to that total.
                if (data.ReadyForFinalReview && data.PreviousPlayers != null && p.PersonId > 0 && !p.JoinedMidSeason)
                {
                    var prior = data.PreviousPlayers.Where(v => v.PersonId == p.PersonId).Take(2).ToArray();
                    if (prior.Length == 1)
                    {
                        int delta = p.Goals - prior[0].Goals;
                        hint += delta == 0 ? "  같은 기록" : (delta > 0 ? "  ▲ " : "  ▼ ") + Math.Abs(delta);
                    }
                }
                // recap-draw-v8: in a paint look the hero and its grade tile are a picture; the roster, its sorting and the pitches stay boxes
                if (!_a3GraphTop)   // recap-draw-v10: the app-layout picture above is this chapter's top
                A3PaintPart(host, "hero", top => A3StatStrip(top, grades,
                    (p.Goals > 0 && p.Goals == scorer.Goals ? "최다 득점" : "선택 선수 득점", p.Goals + "골", hint),
                    ("출전", p.Appearances + "경기", p.Minutes > 0 ? p.Minutes.ToString("N0") + "분" : p.Appearances == 0 ? "미출전" : "모든 대회"),
                    ("도움", p.Assists + "개", p.Name),
                    ("공격 포인트", (p.Goals + p.Assists) + "개", p.Appearances > 0 ? "경기당 " + RecapRcx.PlayerPage.PerGame(p) + "개" : null),
                    ("평균 평점", A3PlayerRate(p.AverageRating), p.Name),
                    ("최다 도움", creator.Assists > 0 ? creator.Assists + "개" : null, creator.Name),
                    ("1군 선수", active.Count + "명", "임대 보낸 선수 제외")), page =>
                {
                    if (review.Leaders.Length == 0) return;
                    page.Grades = review.Counts.ToArray();
                    page.GradeNote = review.Book.Pending ? "진행 중" : null;
                });

                A3PaintPart(host, "team", area => A3FunTeam(area, review));   // season-fun-v1

                // recap-a3-fit5 (jacob 12-23 "실제자리를 빼고 포메를 키우든가"): no 실제 자리 box here; the XI gets its room.
                A3Grid(host,
                    (1.45f, area => A3Roster(area, squad, review)),
                    (1.1f, area =>
                    {
                        A3ElevenModes(area, review);
                        if (A3Columns >= 3) A3PlayerSummary(area, active, p);
                    }));
                A3PaintPart(host, "tier", area => A3FunTier(area, review));   // season-fun-v1
                A3PaintPart(host, "xi", area => A3XiNotes(area, review));   // xi-note-infm-v1; recap-draw-v8 paints the cards: the app's note under each best-XI player
            }
            else if (review.Loans.Length > 0) A3StatStrip(host, grades,
                ("임대 간 선수", review.Loans.Length + "명", "임대 구단 기록"));
            A3Loans(host, review);
            // The short, paged roster and its pitch end together. Put the
            // leaders and profile side by side below them on a small screen.
            if (active.Count != 0 && A3Columns < 3) A3PlayerSummary(host, active, _rcxPlayer);
            A3Availability(host, squad);
        }

        // MatchResult has only the printed name of the award winner. Only count named
        // competitive matches with a unique squad match; missing reports are not zero awards.
        private Dictionary<string, int> A3PlayerAwards(PlayerSeason[] squad)
        {
            var counts = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            if (Rx.Data.Unavailable.Contains("matches")) return counts;
            var unique = new HashSet<string>(squad.GroupBy(p => p.Name.Trim(), StringComparer.OrdinalIgnoreCase)
                .Where(group => group.Count() == 1).Select(group => group.Key), StringComparer.OrdinalIgnoreCase);
            foreach (var game in Rx.Data.Matches)
            {
                if (game == null || game.Friendly || !A3UsableName(game.Potm)) continue;
                string winner = game.Potm.Trim();
                if (!unique.Contains(winner)) continue;
                counts.TryGetValue(winner, out int current);
                counts[winner] = current + 1;
            }
            return counts;
        }

        private void A3Roster(VisualElement host, PlayerSeason[] squad, A3MeritBoard review)
        {
            var active = review.Squad;
            if (!Rx.Players.HasRating && _a3RosterKey == A3RosterKey.Rating) _a3RosterKey = A3RosterKey.Apps;
            double Score(PlayerSeason p) => _a3RosterKey switch
            {
                A3RosterKey.Points => p.Goals + p.Assists,
                A3RosterKey.PerGame => p.Appearances > 0 ? (p.Goals + p.Assists) / (double)p.Appearances : 0,
                A3RosterKey.Score or A3RosterKey.Grade => review.ByPlayer[p].Score ?? 0,
                A3RosterKey.Rating => p.AverageRating,
                _ => p.Appearances
            };
            bool Missing(PlayerSeason p) => _a3RosterKey switch
            {
                A3RosterKey.Score or A3RosterKey.Grade => !review.ByPlayer[p].Score.HasValue,
                A3RosterKey.PerGame => p.Appearances == 0,
                A3RosterKey.Rating => !RecapRcx.PlayerPage.Rated(p),
                _ => false
            };
            var ordered = active.OrderBy(Missing)
                .ThenBy(p => _a3Ascending ? Score(p) : -Score(p))
                .ThenBy(p => p.Name, StringComparer.Ordinal)
                .ThenBy(p => review.ByPlayer[p].Id, StringComparer.Ordinal).ToArray();
            int size = RxWide ? ordered.Length : Math.Clamp((int)((RxHeight - 278f) / A3MeritRow), 5, 18);
            bool combined = A3Columns >= 3;
            var controls = RxLine(host, RxRow);
            if (combined) RxLabel(controls, $"1군 기록  /  {ordered.Length}명", 16f, TextColor, true, 1.8f);
            void Sort(A3RosterKey key, string name)
            {
                bool selected = key == _a3RosterKey;
                string suffix = !selected ? "" : _a3Ascending ? " ▲" : " ▼";
                RxButton(controls, name + suffix, () => A3OrderBy(key), selected, 1f);
            }
            Sort(A3RosterKey.Apps, "출전");
            Sort(A3RosterKey.Points, "공격 포인트");
            Sort(A3RosterKey.PerGame, "경기당");
            if (Rx.Players.HasRating) Sort(A3RosterKey.Rating, "평점");
            if (size >= ordered.Length || _a3FirstPlayer >= ordered.Length) _a3FirstPlayer = 0;
            var rows = ordered.Skip(_a3FirstPlayer).Take(size).ToArray();
            A3PageKeys(RxWidth < 1460f && ordered.Length > size ? RxLine(host, RxRow) : controls,
                _a3FirstPlayer, ordered.Length, size, index => _a3FirstPlayer = index);

            if (combined && RxHasDetail("players")) RxButton(controls, "전체 보기", () => RxDetail("players"));

            var awards = A3PlayerAwards(squad);
            bool detailed = A3Columns >= 3;
            bool compact = (A3Columns == 1 && RxWidth < 660f) || (A3Columns == 2 && RxWidth < 1010f);
            bool meter = RxWide && rows.Any(RecapRcx.PlayerPage.Rated);
            string[] Values(PlayerSeason p) => new[]
            {
                p.Name,
                detailed && p.Age > 0 ? p.Age.ToString() : null,
                p.Appearances.ToString(),
                !compact && p.Starts >= 0 && p.Starts <= p.Appearances ? p.Starts.ToString() : null,
                !compact && p.Minutes > 0 ? p.Minutes.ToString("N0") : null,
                p.Goals.ToString(), p.Assists.ToString(),
                _a3RosterKey == A3RosterKey.Points ? (p.Goals + p.Assists).ToString() : null,
                _a3RosterKey == A3RosterKey.PerGame ? RecapRcx.PlayerPage.PerGame(p) : null,
                A3PlayerRate(p.AverageRating),
                !compact && awards.TryGetValue(p.Name.Trim(), out int count) && count <= p.Appearances ? count.ToString() : null,
                detailed ? p.ContractEnd?.ToString("yy.MM.dd") : null,
                detailed ? A3Wage(p) : null
            };
            A3Table(host, combined ? null : "1군 기록", new[] { "선수", "나이", "출전", "선발", "분", "골", "도움", "합계", "경기당",
                    "평점", "최우수", "계약 끝", "주급" },
                rows.Select(Values), size, highlight: Array.IndexOf(rows, _rcxPlayer), detail: "players",
                weights: new[] { 3.25f, .55f, .68f, .68f, .85f, .56f, .61f, .66f, .82f, .79f, .91f, 1.59f, 1.57f },
                prefix: (row, index) => A3PlayerFace(row, rows[index]),
                pick: index => A3MeritPick(review, review.ByPlayer[rows[index]]),
                suffix: (row, index) =>
                {
                    var player = rows[index];
                    if (meter)
                    {
                        var bar = RxLine(row, 12f);
                        bar.style.marginLeft = new StyleLength(RxUnit(6f));
                        RxFixed(bar, 44f);
                        if (RecapRcx.PlayerPage.Rated(player))
                            RxBar(bar, (float)(player.AverageRating / 10d), player.AverageRating >= 7 ? SeasonGold : DimColor);
                    }
                    A3ScoreCells(row, review.ByPlayer[player]);
                }, height: A3MeritRow, suffixWidth: meter ? 158f : 108f,
                suffixHead: row => A3ScoreHeader(row, meter),
                afterRow: (card, index) => A3MeritDetail(card, review, review.ByPlayer[rows[index]]));
        }

        // The old full-time pass overlay is retired. Show one compact recap next to the XI.
        private void A3ActualPositions(VisualElement host)
        {
            var board = PositionReports.Recent(Rx.Data);
            if (board?.rows == null || board.rows.Length == 0)
            {
                RxLabel(RxLine(host, RxRow), "경기 후 평균 위치가 쌓이면 실제 자리를 보여 드려요.", 15f, DimColor);
                return;
            }
            var form = board.forms.FirstOrDefault(f => f.id == board.form);
            var card = RxCard(host, "실제 자리 · 최근 5경기", RxGap, (form?.label ?? "") + " · " + board.n + "경기");
            foreach (var row in board.rows.Take(3))
                RxLabel(RxLine(card, RxRow), row.line, 16f, row.hot ? SeasonGold : TextColor, row.hot);
        }

        // Pitch.Lines starts at the forwards. Rotate the order, not the underlying lineup.
        private void A3BestEleven(VisualElement host, IReadOnlyList<PlayerSeason> squad)
        {
            var pitches = Rx.Doc.Sections.Where(s => s.Id == "lineup").SelectMany(s => s.Blocks)
                .OfType<Pitch>().Where(t => t.Lines.Count > 0).ToArray();
            var pitch = pitches.FirstOrDefault(t => (t.Caption ?? "").Contains("베스트") ||
                (t.Caption ?? "").IndexOf("best", StringComparison.OrdinalIgnoreCase) >= 0) ?? pitches.FirstOrDefault();
            if (pitch == null) return;
            var lines = pitch.Lines.Where(line => line != null)
                .Select(line => line.Where(s => s != null && A3UsableName(s.Name)).OrderBy(s => s.X).ToArray())
                .Where(line => line.Length > 0).Reverse().ToArray();
            // A 4-3-3 has six rows in FM and the pitch lies on its side: a lone striker and the wingers share the last one, the wingers half a step back.
            if (lines.Length == 6 && lines[5].Length == 1 && lines[4].All(s => Math.Abs(s.X - lines[5][0].X) > 18f))
                lines = lines.Take(4).Append(lines[4].Select(s => s with { Deep = true }).Concat(lines[5]).OrderBy(s => s.X).ToArray()).ToArray();
            if (lines.Sum(t => t.Length) < 2) return;
            var players = squad.GroupBy(p => p.Name, StringComparer.Ordinal).Where(g => g.Count() == 1)
                .ToDictionary(g => g.Key, g => g.First(), StringComparer.Ordinal);
            string Rating(PitchPlayer s)
            {
                if (players.TryGetValue(s.Name, out var found) && RecapRcx.PlayerPage.Rated(found))
                    return A3PlayerRate(found.AverageRating);
                return double.TryParse(s.Rating?.Replace(',', '.'), NumberStyles.AllowDecimalPoint,
                    CultureInfo.InvariantCulture, out double value) ? A3PlayerRate(value) : null;
            }
            string title = A3UsableName(pitch.Caption) ? pitch.Caption : "선발 배치";
            if (A3Columns < 2 || lines.Length > 5 || lines.Max(t => t.Length) > 5 ||
                A3PitchLane(lines.Length) < 92f)
            {
                var spots = lines.SelectMany(line => line).Take(11).ToArray();
                A3Table(host, title, new[] { "선수", "평점", "골", "도움" },
                    spots.Select(s => new[] { s.Name, Rating(s), s.Goals.ToString(), s.Assists.ToString() }),
                    11, detail: "lineup", weights: new[] { 3.4f, 1.2f, .8f, 1f },
                    prefix: (row, i) =>
                    {
                        players.TryGetValue(spots[i].Name, out var p);
                        A3PlayerFace(row, p, 24f, spots[i].Portrait, spots[i].Number, spots[i].Name);
                    });
                return;
            }

            var card = RxCard(host, title);
            if (RxHasDetail("lineup")) RxAction(card, () => RxDetail("lineup"));
            // xi-grass-v1 (jacob 12-24 "좀더 자연스럽게", 시안 A): no box behind a player. One marked pitch, and on it only the
            // photo in its rating ring, the rating on the ring's edge and the whole name underneath.
            var lanes = A3Grass(card, lines.Length, lines.Max(t => t.Length), out float height, out float fieldHeight);
            for (int i = 0; i < lines.Length; i++)
                for (int j = 0; j < lines[i].Length; j++)
                {
                    var spot = lines[i][j];
                    players.TryGetValue(spot.Name, out var p);
                    double rv = p != null && RecapRcx.PlayerPage.Rated(p) ? p.AverageRating :
                        double.TryParse(spot.Rating?.Replace(',', '.'), NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out double sv) ? sv : 0.0;
                    int tier = RxRingTier(rv, p != null && p == Rx.Players.Mvp);
                    var tile = A3GrassSpot(lanes[i], A3ShortName(spot.Name), Rating(spot) is string score ? score + (tier == 5 ? "★" : "") : null,
                        RxRingInk[tier], RxRingTexture(rv, tier), height, A3PitchLane(lines.Length), p != null && _rcxPlayer == p,
                        clip => A3PlayerFace(clip, p, 48f, spot.Portrait, spot.Number, spot.Name));
                    // Attacking right, our left is on top: every man moves from the even spread to FM's own column (form-one-v1).
                    A3GrassPlace(tile, spot.X, spot.Deep, j, lines[i].Length, height, fieldHeight);
                    if (p != null) RxAction(tile, () => A3ChooseProfile(p));
                }
        }

        // The width one line of the formation gets on the pitch (the right column of the chapter's 1.45 : 1.1 grid).
        private float A3PitchLane(int lines) => ((RxWidth - RxGap) * 1.1f / 2.55f - 2f * A3Pad) / Math.Max(1, lines);

        // The lane spreads its men evenly; this moves one to FM's own column (X of Formations.Rows), half a step back when he stands behind his row.
        private void A3GrassPlace(VisualElement tile, float x, bool deep, int index, int count, float height, float fieldHeight)
        {
            float even = (index + 1) * fieldHeight / (count + 1f) + (2f * index + 1f - count) * height / (2f * (count + 1f));
            float at = Math.Clamp(x / 100f * fieldHeight, height / 2f, fieldHeight - height / 2f);
            if (Math.Abs(at - even) > 1f) tile.style.top = new StyleLength(RxUnit(at - even));
            if (deep) tile.style.left = new StyleLength(RxUnit(-12f));
        }

        // xi-grass-v1: one pitch lying on its side (we attack to the right), drawn with plain boxes: no texture, no repaint.
        // Returns one see-through column per line of the formation.
        private VisualElement[] A3Grass(VisualElement card, int lines, int deepest, out float height, out float fieldHeight)
        {
            height = deepest >= 5 ? 88f : 104f;
            float full = fieldHeight = Math.Max(4, deepest) * height;
            var field = RxLine(card, fieldHeight, 2f);
            field.style.backgroundColor = new StyleColor(PitchStripeA);
            if (_clip) field.style.overflow = _hidden;
            RxRound(field, RxUnit(6f));
            VisualElement Mark(float left, float width)
            {
                var mark = new VisualElement { pickingMode = PickingMode.Ignore };
                mark.style.position = new StyleEnum<Position>(Position.Absolute);
                mark.style.left = new StyleLength(Length.Percent(left));
                mark.style.width = new StyleLength(Length.Percent(width));
                field.Add(mark);
                return mark;
            }
            for (int i = 1; i < 10; i += 2)
            {
                var stripe = Mark(i * 10f, 10f);
                stripe.style.top = stripe.style.bottom = new StyleLength(0f);
                stripe.style.backgroundColor = new StyleColor(PitchStripeB);
            }
            var ink = PitchMarking;
            ink.a = .34f;
            float edge = Math.Max(1f, RxUnit(1.5f));
            // sides: which borders are drawn (left, right, top, bottom)
            void Box(float left, float width, float tall, bool l, bool r, bool ends)
            {
                var box = Mark(left, width);
                box.style.top = box.style.bottom = new StyleLength(RxUnit((full - tall) / 2f));
                box.style.borderLeftWidth = new StyleFloat(l ? edge : 0f);
                box.style.borderRightWidth = new StyleFloat(r ? edge : 0f);
                box.style.borderTopWidth = box.style.borderBottomWidth = new StyleFloat(ends ? edge : 0f);
                box.style.borderLeftColor = box.style.borderRightColor = box.style.borderTopColor = box.style.borderBottomColor = new StyleColor(ink);
            }
            float inner = fieldHeight - 10f;
            Box(1f, 98f, inner, true, true, true);
            Box(1f, 49f, inner, false, true, false);
            Box(1f, 14f, inner * .58f, false, true, true);
            Box(1f, 5f, inner * .28f, false, true, true);
            Box(85f, 14f, inner * .58f, true, false, true);
            Box(94f, 5f, inner * .28f, true, false, true);
            var circle = Mark(50f, 0f);
            float across = RxUnit(fieldHeight * .34f);
            circle.style.width = circle.style.height = new StyleLength(across);
            circle.style.marginLeft = new StyleLength(-across / 2f);
            circle.style.top = new StyleLength(RxUnit(fieldHeight * .33f));
            circle.style.borderLeftWidth = circle.style.borderRightWidth = circle.style.borderTopWidth = circle.style.borderBottomWidth = new StyleFloat(edge);
            circle.style.borderLeftColor = circle.style.borderRightColor = circle.style.borderTopColor = circle.style.borderBottomColor = new StyleColor(ink);
            RxRound(circle, across / 2f);
            var lanes = new VisualElement[lines];
            for (int i = 0; i < lines; i++)
            {
                lanes[i] = RxStack(field);
                lanes[i].style.alignSelf = new StyleEnum<Align>(Align.Stretch);
                lanes[i].style.alignItems = new StyleEnum<Align>(Align.Center);
                lanes[i].style.justifyContent = new StyleEnum<Justify>(Justify.SpaceEvenly);
            }
            return lanes;
        }

        // One man on the grass: photo in a ring, a pill on the ring's lower edge, the name below. The tile is as wide as the
        // name needs, so the name is never cut; a long one steps down to 16 and 14 px to stay inside its own line.
        private VisualElement A3GrassSpot(VisualElement lane, string name, string pill, Color ink, Texture2D ringPicture,
            float height, float room, bool chosen, Action<VisualElement> face)
        {
            bool tight = height < 100f;
            var tile = new VisualElement();
            tile.style.flexShrink = new StyleFloat(0f);
            tile.style.alignItems = new StyleEnum<Align>(Align.Center);
            tile.style.minWidth = new StyleLength(RxUnit(84f));
            tile.style.paddingTop = new StyleLength(RxUnit(2f));
            tile.style.backgroundColor = new StyleColor(chosen ? new Color(1f, .80f, .30f, .24f) : new Color(1f, 1f, 1f, 0f));
            RxRound(tile, RxUnit(8f));
            lane.Add(tile);
            float box = tight ? 50f : 58f;
            var ring = new VisualElement { pickingMode = PickingMode.Ignore };
            ring.style.width = ring.style.height = new StyleLength(RxUnit(box));
            ring.style.flexShrink = new StyleFloat(0f);
            ring.style.alignItems = new StyleEnum<Align>(Align.Center);
            ring.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            if (ringPicture != null) SetPicture(ring, ringPicture);
            else
            {
                ring.style.borderTopWidth = ring.style.borderBottomWidth = ring.style.borderLeftWidth = ring.style.borderRightWidth = new StyleFloat(RxUnit(3f));
                ring.style.borderTopColor = ring.style.borderBottomColor = ring.style.borderLeftColor = ring.style.borderRightColor = new StyleColor(ink);
                RxRound(ring, RxUnit(box / 2f));
            }
            tile.Add(ring);
            if (face != null)
            {
                float photo = box - 10f;
                var clip = new VisualElement { pickingMode = PickingMode.Ignore };
                clip.style.width = clip.style.height = new StyleLength(RxUnit(photo));
                clip.style.flexShrink = new StyleFloat(0f);
                clip.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
                clip.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                clip.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                RxRound(clip, RxUnit(photo / 2f));
                ring.Add(clip);
                face(clip);
                if (clip.childCount > 0) clip[0].style.marginRight = new StyleLength(0f);
            }
            if (pill != null)
            {
                var under = new VisualElement { pickingMode = PickingMode.Ignore };
                under.style.position = new StyleEnum<Position>(Position.Absolute);
                under.style.left = under.style.right = new StyleLength(RxUnit(-24f));
                under.style.bottom = new StyleLength(RxUnit(-8f));
                under.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                under.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                ring.Add(under);
                RxXiPill(under, pill, ink, new Color(.05f, .1f, .06f), 14f, 19f, 40f);
            }
            float letters = 0f;
            foreach (char c in name ?? "") letters += c >= '\u1100' ? .92f : char.IsUpper(c) ? .70f : .58f;
            float size = letters * 18f <= room ? 18f : letters * 16f <= room ? 16f : 14f;
            var label = RxLabel(tile, name, size, Color.white, true, 0f);
            label.style.height = new StyleLength(RxUnit(tight ? 24f : 27f));
            label.style.marginTop = new StyleLength(RxUnit(7f));
            label.style.marginBottom = label.style.marginLeft = label.style.marginRight = new StyleLength(0f);
            label.style.paddingTop = label.style.paddingBottom = new StyleLength(0f);
            label.style.paddingLeft = label.style.paddingRight = new StyleLength(RxUnit(2f));
            label.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            return tile;
        }

        // xi-ring-a3: surname only on the small tiles (Korean or one-word names stay whole) so names stop being cut.
        private static string A3ShortName(string name)
        {
            var n = (name ?? "").Trim();
            // A foreign name written in Hangul ('크리스티안 에릭센') gives its surname too; '김 민수' stays whole.
            if (n.Length == 0 || n.Length <= 6 && n.Any(c => c >= '\uAC00' && c <= '\uD7A3')) return n;
            var parts = n.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
            return parts.Length > 1 ? parts[parts.Length - 1] : n;
        }

        // xi-ring-a3: a small badge = ball + goals (white) or assists + boot (blue); 0 stays, dimmed. Words only if an icon can't be made.
        private void RxXiMini(VisualElement parent, int n, bool goals)
        {
            var ink = goals ? new Color(.07f, .07f, .07f) : new Color(.02f, .09f, .17f);
            var b = new VisualElement();
            b.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            b.style.alignItems = new StyleEnum<Align>(Align.Center);
            b.style.flexShrink = new StyleFloat(0f);
            b.style.height = new StyleLength(RxUnit(17f));
            b.style.paddingLeft = b.style.paddingRight = new StyleLength(RxUnit(4f));
            b.style.marginRight = new StyleLength(RxUnit(4f));
            b.style.backgroundColor = new StyleColor(goals ? Color.white : new Color(.35f, .66f, 1f));
            RxRound(b, RxUnit(8.5f));
            if (n == 0) b.style.opacity = new StyleFloat(.4f);
            parent.Add(b);
            var icon = RxXiIcon(goals);
            VisualElement pic = null;
            if (icon != null)
            {
                pic = new VisualElement();
                pic.style.width = pic.style.height = new StyleLength(RxUnit(goals ? 11f : 13f));
                pic.style.flexShrink = new StyleFloat(0f);
                SetPicture(pic, icon);
            }
            if (goals && pic != null) { pic.style.marginRight = new StyleLength(RxUnit(2f)); b.Add(pic); }
            var num = RxLabel(b, n.ToString(CultureInfo.InvariantCulture) + (pic == null ? (goals ? "골" : "도움") : ""), 12f, ink, true, 0f);
            num.style.paddingTop = num.style.paddingBottom = num.style.paddingLeft = num.style.paddingRight = new StyleLength(0f);
            num.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            if (!goals && pic != null) { pic.style.marginLeft = new StyleLength(RxUnit(2f)); b.Add(pic); }
        }

        private void A3PlayerSummary(VisualElement host, IReadOnlyList<PlayerSeason> squad, PlayerSeason selected)
        {
            var items = new List<(string Title, PlayerSeason Player, string Result)>();
            void Leader(string name, Func<PlayerSeason, double> score, string unit)
            {
                var first = squad.Where(p => score(p) > 0).OrderByDescending(score)
                    .ThenByDescending(p => p.Appearances).FirstOrDefault();
                if (first != null)
                    items.Add((name, first, score(first).ToString(unit.Length == 0 ? "0.00" : "#,0") + unit));
            }
            Leader("평점", p => RecapRcx.PlayerPage.Rated(p) ? p.AverageRating : 0, "");
            Leader("출전 시간", p => p.Minutes, "분");
            Leader("득점", p => p.Goals, "골");
            Leader("도움", p => p.Assists, "개");
            Leader("공격 포인트", p => p.Goals + p.Assists, "개");
            Leader("21세 이하 출전", p => p.Age is > 0 and <= 21 ? p.Appearances : 0, "경기");
            bool split = A3Columns >= 3 && RxWidth >= 1450f;
            void Leaders(VisualElement column)
            {
                if (items.Count == 0) return;
                var card = RxCard(column, "부문별 1위", column.childCount > 0 ? RxGap : 0f);
                int index = 0;
                foreach (var item in items)
                {
                    var row = RxLedgerLine(card, index++, selected == item.Player, split ? 52f : A3MeritRow);
                    A3PlayerFace(row, item.Player, split ? 32f : 24f);
                    if (split)
                    {
                        var label = RxStack(row, 2.6f);
                        RxLabel(RxLine(label, 20f), item.Title, 14f, DimColor);
                        RxLabel(RxLine(label, 26f), item.Player.Name, 16f, TextColor, true);
                    }
                    else
                    {
                        RxLabel(row, item.Title, 14f, DimColor, false, 1.35f);
                        RxLabel(row, item.Player.Name, 16f, TextColor, true, 2f);
                    }
                    RxLabel(row, item.Result, 16f, SeasonGold, true, 1f, true);
                    RxAction(row, () => A3ChooseProfile(item.Player));
                }
            }
            void Profile(VisualElement column)
            {
                var profile = RxCard(column, selected.Name, column.childCount > 0 ? RxGap : 0f,
                    selected.JoinedMidSeason ? "시즌 도중 합류" : A3UsableName(selected.Position) ? selected.Position : null);
                var summary = RxLine(profile, Math.Max(88f, RxRow * 3f));
                A3PlayerFace(summary, selected, 80f);
                var labels = RxStack(summary, 1f, 6f);
                var identity = new[] { selected.SquadNumber > 0 ? "등번호 " + selected.SquadNumber : null,
                    selected.Age > 0 ? selected.Age + "세" : null };
                if (identity.Any(A3UsableName))
                    RxLabel(RxLine(labels, 22f), string.Join("   ", identity.Where(A3UsableName)), 14f, DimColor);
                RxLabel(RxLine(labels, RxRow), $"{selected.Goals}골   {selected.Assists}도움", 18f, SeasonGold, true);
                RxLabel(RxLine(labels, 24f), selected.Appearances + "경기 출전", 16f, TextColor, true);
                if (selected.Goals > 0 && selected.Appearances > 0)
                    RxPair(profile, "한 골당 출전", $"{selected.Appearances / (double)selected.Goals:0.00}경기", 0);
                void Rate(string label, int total, string unit)
                {
                    double value = total / (double)selected.Appearances;
                    var line = RxLine(profile, RxRow);
                    RxLabel(line, label, 14f, DimColor, false, 1.7f);
                    RxLabel(line, value.ToString("0.00") + unit, 16f, TextColor, true, 1f, true);
                    RxBar(RxLine(profile, 7f), (float)value, SeasonGold, 5f);
                }
                if (selected.Appearances > 0)
                {
                    Rate("경기당 득점", selected.Goals, "골");
                    Rate("경기당 도움", selected.Assists, "개");
                    Rate("경기당 공격 포인트", selected.Goals + selected.Assists, "개");
                }
                if (selected.ContractEnd.HasValue)
                    RxPair(profile, "계약 끝", selected.ContractEnd.Value.ToString("yyyy.MM.dd"), 1);
                var value = A3Range(selected.ValueMin, selected.ValueMax);
                if (value != null) RxPair(profile, "현재 몸값", value, 2);
            }
            if (A3Columns == 2 || split) A3Grid(host, (1f, Leaders), (1f, Profile));
            else
            {
                Leaders(host);
                Profile(host);
            }
        }

        private void A3Availability(VisualElement host, PlayerSeason[] squad)
        {
            var injuries = Rx.Data.Unavailable.Contains("injuries") ? Array.Empty<InjuryRecord>() :
                Rx.Data.Injuries.Where(r => r != null && r.Active == true && A3UsableName(r.Player)).ToArray();
            var active = squad.Where(p => p.Injured == true && !p.LoanedOut).ToArray();
            var care = injuries.Select(r =>
            {
                var player = r.PersonId > 0 ? active.FirstOrDefault(p => p.PersonId == r.PersonId) : null;
                return new[] { r.Player, r.Description, r.Duration, player?.InjuryDays >= 0 ? player.InjuryDays + "일" : null };
            }).Concat(active.Where(p => !injuries.Any(r => r.PersonId > 0 && p.PersonId > 0 ?
                    r.PersonId == p.PersonId : r.Player == p.Name))
                .Select(p => new[] { p.Name, p.InjuryText, null, p.InjuryDays >= 0 ? p.InjuryDays + "일" : null }));
            var loans = squad.Where(p => !p.LoanedOut && p.LoanIn == true)
                .Select(p => new[] { p.Name, p.LoanFrom, p.Appearances.ToString() });
            var youth = squad.Where(p => !p.LoanedOut && p.Age is > 0 and <= 21 && p.Appearances > 0)
                .OrderByDescending(p => p.Appearances).ThenByDescending(p => p.Minutes)
                .Select(p => new[] { p.Name, p.Age + "세", p.Appearances.ToString(),
                    p.Minutes > 0 ? p.Minutes.ToString("N0") : null });
            int limit = Math.Clamp((int)((RxHeight - (RxWide ? 940f : 810f)) / RxLedgerHeight), 2, A3Rows);
            A3Grid(host,
                (1f, area => A3Table(area, "부상 중", new[] { "선수", "부상", "기간", "복귀까지" }, care, limit, 2,
                    detail: RxHasDetail("injuries") ? "injuries" : "players", weights: new[] { 2f, 1.7f, 1f, 1f })),
                (1f, area => A3Table(area, "임대 영입", new[] { "선수", "원소속 구단", "출전" }, loans, limit, 2,
                    detail: "transfers", weights: new[] { 2.3f, 1.8f, .8f }, badgeBefore: 1)),
                (1f, area => A3Table(area, "21세 이하 출전", new[] { "선수", "나이", "경기", "분" }, youth, limit,
                    detail: "players", weights: new[] { 2.2f, .8f, .8f, .85f })),
                (1f, area => A3AgeBands(area, squad)));
        }

        private sealed class A3DealView
        {
            internal readonly TransferDeal Deal;
            internal readonly bool Incoming;
            internal readonly PlayerSeason Player;
            internal readonly int? Apps, Goals, Assists;
            internal readonly double? Rating;
            internal readonly string Value;
            // SeasonData folds missing fees into zero. Do not claim a free transfer.
            internal double? Fee => double.IsFinite(Deal.Fee) && Deal.Fee > 0 ? Deal.Fee : null;
            internal int? Points => Goals + Assists;
            internal string Kind => Deal.Loan ? "임대" : Fee > 0 ? "이적" : null;

            internal A3DealView(TransferDeal deal, bool incoming, IReadOnlyList<PlayerSeason> squad)
            {
                Deal = deal;
                Incoming = incoming;
                // A departure's current numbers belong to that player's current club.
                // Never fill them with this club's old copy of his stats.
                if (incoming)
                {
                    var hits = squad.Where(p => deal.PersonId > 0 ? p.PersonId == deal.PersonId :
                        string.Equals(p.Name, deal.Player, StringComparison.OrdinalIgnoreCase)).Take(2).ToArray();
                    if (hits.Length == 1) Player = hits[0];
                }
                Apps = Player?.Appearances ?? deal.NowApps;
                Goals = Player?.Goals ?? deal.NowGoals;
                Assists = Player?.Assists ?? deal.NowAssists;
                var rating = Player?.AverageRating ?? deal.NowRating;
                if (rating is > 0 and <= 10 && Apps != 0) Rating = rating;
                Value = A3Range(deal.NowValueMin, deal.NowValueMax) ?? A3Range(Player?.ValueMin, Player?.ValueMax);
            }
        }

        private void A3Market(VisualElement host)
        {
            var data = Rx.Data;
            bool transfers = !data.Unavailable.Contains("transfers");
            bool finances = !data.Unavailable.Contains("finances");
            var squad = Rx.Players.Rows;
            var all = transfers ? data.Arrivals.Where(t => t != null && A3UsableName(t.Player))
                    .Select(t => new A3DealView(t, true, squad))
                    .Concat(data.Departures.Where(t => t != null && A3UsableName(t.Player))
                        .Select(t => new A3DealView(t, false, squad)))
                    .OrderBy(t => t.Deal.Date ?? DateTime.MaxValue).ToArray() : Array.Empty<A3DealView>();
            var incoming = all.Where(t => t.Incoming).ToArray();
            double? net = transfers ? data.NetSpend : null;
            string Ratio(double? used, double? total) => used.HasValue && total > 0 &&
                double.IsFinite(used.Value) && double.IsFinite(total.Value)
                    ? (100d * used.Value / total.Value).ToString("0.#") + "%" : null;
            A3Stats(host,
                (net < 0 ? "순수입" : "순지출", net.HasValue ? A3Money(Math.Abs(net.Value)) : null, "이적료 차이"),
                ("영입 지출", transfers ? A3Money(data.FeesPaid) : null, "이적료 합계"),
                ("방출 수입", transfers ? A3Money(data.FeesReceived) : null, "이적료 합계"),
                ("영입", transfers && (data.FeesPaid.HasValue || incoming.Length > 0) ? data.Arrivals.Count + "명" : null, "임대 포함"),
                ("방출", transfers && (data.FeesReceived.HasValue || all.Length > incoming.Length) ? data.Departures.Count + "명" : null, "임대 포함"),
                ("이적 예산 잔여", finances ? Ratio(data.TransferBudget, data.TransferBudgetStart) : null, "시작 예산 대비"),
                ("주급 사용", finances ? Ratio(data.WeeklyWages, data.WeeklyWageBudget) : null, "주급 예산 대비"),
                ("구단 잔액", finances ? A3Money(data.BalanceEnd) : null, A3MoneyUnit));

            A3Grid(host,
                (1.5f, area => A3Ledger(area, all)),
                (1f, area =>
                {
                    if (transfers) A3CashFlow(area, incoming);
                    A3DealChart(area, incoming);
                    if (A3Columns >= 3)
                        A3Grid(area, (1f, panel => A3Budgets(panel, finances)),
                            (1f, panel => A3MonthlyMoney(panel, all)));
                    else
                    {
                        A3Budgets(area, finances);
                        A3MonthlyMoney(area, all);
                    }
                    var impact = incoming.Where(t => t.Apps > 0 && t.Fee.HasValue && t.Points >= 0)
                        .OrderByDescending(t => t.Points).ThenBy(t => t.Fee).ToArray();
                    A3Table(area, "유상 영입 성과  ·  시즌 전체 기록", new[] { "선수", "이적료", "출전", "골+도움", "1개당 비용", "평점" },
                        impact.Select(t => new[] { t.Deal.Player, A3Money(t.Fee), t.Apps.ToString(),
                            t.Points.ToString(), t.Points > 0 ? A3Money(t.Fee / t.Points) : null, A3PlayerRate(t.Rating) }),
                        RxWide ? 6 : RxSmall ? 3 : 4, detail: "transfers",
                        weights: new[] { 2.5f, 1.1f, .76f, .92f, 1.25f, .86f });
                }));
            var review = A3Evaluation;
            A3Grid(host, (1.3f, area => A3WageScatter(area, review)), (1.15f, area => A3WageRank(area, review)), (1f, A3ContractYears));
            if (RxWide)
                A3Grid(host,
                    (1.1f, area => A3Table(area, "지금 몸값", new[] { "선수", "범위" },
                        all.Where(t => t.Value != null).OrderByDescending(t => t.Fee).Select(t => new[] { t.Deal.Player, t.Value }),
                        3, weights: new[] { 1f, 1.2f })),
                    (1f, area => A3Table(area, "계약별 인원", new[] { "계약", "영입", "방출" },
                        all.Where(t => t.Kind != null).GroupBy(t => t.Kind)
                            .Select(g => new[] { g.Key, g.Count(t => t.Incoming).ToString(), g.Count(t => !t.Incoming).ToString() }), 3)),
                    (1f, area => A3Table(area, "임대 수입", new[] { "선수", "날짜", "금액" },
                        all.Where(t => !t.Incoming && t.Deal.Loan && t.Fee > 0)
                            .Select(t => new[] { t.Deal.Player, t.Deal.Date?.ToString("MM.dd"), A3Money(t.Fee) }), 3)),
                    (1f, area => A3YearMoney(area, finances)));
        }

        private void A3Ledger(VisualElement area, A3DealView[] all)
        {
            if (all.Length == 0) return;
            int limit = _a3Rec != null ? 22 : Math.Clamp((int)((RxHeight - (RxWide ? 341f : 215f)) / RxLedgerHeight), 5, 22);   // a painted page scrolls
            if (_a3FirstDeal >= all.Length) _a3FirstDeal = 0;
            if (all.Length > limit && _a3Rec == null)
            {
                var pager = RxLine(area, RxRow);
                RxLabel(pager, "이적 내역", 16f, TextColor, true);
                A3PageKeys(pager, _a3FirstDeal, all.Length, limit, index => _a3FirstDeal = index);
            }
            var part = all.Skip(_a3FirstDeal).Take(limit).ToArray();
            bool wide = A3Columns >= 3;
            bool narrow = A3Columns == 1 && RxWidth < 660f;
            string[] Values(A3DealView v) => new[]
            {
                v.Deal.Player, v.Incoming ? "영입" : "방출", v.Deal.Date?.ToString("MM.dd"),
                !narrow ? v.Deal.OtherClub : null, wide ? v.Kind : null, A3Money(v.Fee),
                !narrow ? v.Apps?.ToString() : null, v.Goals?.ToString(), v.Assists?.ToString(),
                A3PlayerRate(v.Rating), wide ? v.Value : null
            };
            A3Table(area, "영입과 방출", new[] { "선수", "구분", "날짜", "상대 구단",
                    "계약", "이적료", "출전", "골", "도움", "평점", "지금 몸값" },
                part.Select(Values), limit, 4, detail: "transfers",
                weights: new[] { 2.65f, .69f, .81f, 2.25f, 1.07f, 1.05f, .62f, .51f, .61f, .74f, 2.1f },
                prefix: (row, i) =>
                {
                    var t = part[i];
                    var art = t.Player == null ? Rx.Doc.Artwork?.Face(t.Deal.PersonId) : null;
                    A3PlayerFace(row, t.Player, 24f, art, name: t.Deal.Player);
                }, badgeBefore: 3);
            if (_a3Rec != null && all.Length > limit && A3RecLast(area) is { } box)   // recap-draw-v5: the pages as click slots
            {
                int start = _a3FirstDeal;
                box.PagerText = $"{start + 1}~{Math.Min(all.Length, start + limit)} / {all.Length}";
                if (start > 0) box.PagerPrev = A3RecAction(() => { _a3FirstDeal = Math.Max(0, start - limit); RxRefresh(); });
                if (start + limit < all.Length) box.PagerNext = A3RecAction(() => { _a3FirstDeal = start + limit; RxRefresh(); });
            }
        }

        private void A3CashFlow(VisualElement area, A3DealView[] incoming)
        {
            var d = Rx.Data;
            if (!d.FeesPaid.HasValue || !d.FeesReceived.HasValue ||
                !double.IsFinite(d.FeesPaid.Value) || !double.IsFinite(d.FeesReceived.Value)) return;
            if (_a3Rec != null)   // recap-draw-v5
            {
                var items = new List<(char, string, string, float, bool)>();
                double most = Math.Max(1d, Math.Max(d.FeesPaid.Value, d.FeesReceived.Value));
                items.Add(('p', "영입 지출", A3Money(d.FeesPaid.Value), 0f, true)); items.Add(('b', null, null, (float)(d.FeesPaid.Value / most), true));
                items.Add(('p', "방출 수입", A3Money(d.FeesReceived.Value), 0f, false)); items.Add(('b', null, null, (float)(d.FeesReceived.Value / most), false));
                if (d.NetSpend is double n && double.IsFinite(n)) items.Add(('p', n >= 0 ? "순지출" : "순수입", A3Money(Math.Abs(n)), 0f, true));
                var best = incoming.Where(t => t.Player != null && t.Fee > 0 && t.Points > 0).OrderBy(t => t.Fee / t.Points).FirstOrDefault();
                if (best != null && A3Columns >= 3)
                {
                    string tag = best.Player.SquadNumber > 0 ? best.Player.SquadNumber.Value.ToString() : StringInfo.GetNextTextElement(best.Deal.Player.Trim());
                    items.Add(('f', best.Player.Name, tag, 0f, false));
                    items.Add(('t', $"{best.Apps}경기   {best.Goals}골   {best.Assists}도움", null, 0f, false));
                    items.Add(('t', $"시즌 공격 포인트당 {A3Money(best.Fee / best.Points)}", null, 0f, true));
                }
                A3RecAdd(area, new BoardArt.PageBox { Kind = BoardArt.BoxKind.Lines, Title = "이적료 흐름", Hint = A3MoneyUnit, Items = items.ToArray() });
                return;
            }
            var card = RxCard(area, "이적료 흐름", 0f, A3MoneyUnit);
            var body = RxLine(card);
            var bars = RxStack(body, 1.4f);
            var maximum = Math.Max(1d, Math.Max(d.FeesPaid.Value, d.FeesReceived.Value));
            void Amount(string title, double value, Color tone)
            {
                var row = RxLine(bars, RxRow);
                RxLabel(row, title, 16f, DimColor);
                RxLabel(row, A3Money(value), 16f, tone, true, 1.3f, true);
                RxBar(RxLine(bars, 8f), (float)(value / maximum), tone, 8f);
            }
            Amount("영입 지출", d.FeesPaid.Value, SeasonGold);
            Amount("방출 수입", d.FeesReceived.Value, DimColor);
            if (d.NetSpend is double net && double.IsFinite(net))
            {
                var netLine = RxLine(bars, RxRow, 4f);
                RxLabel(netLine, net >= 0 ? "순지출" : "순수입", 16f, TextColor, true);
                RxLabel(netLine, A3Money(Math.Abs(net)), 18f, SeasonGold, true, 1.3f, true);
            }
            var star = incoming.Where(t => t.Player != null && t.Fee > 0 && t.Points > 0)
                .OrderBy(t => t.Fee / t.Points).FirstOrDefault();
            if (star == null || A3Columns < 3) return;
            var profile = RxStack(body, 1f, RxGap);
            var top = RxLine(profile, 48f);
            A3PlayerFace(top, star.Player, 46f);
            RxLabel(top, star.Deal.Player, 16f, TextColor, true);
            RxLabel(RxLine(profile, RxRow), $"{star.Apps}경기   {star.Goals}골   {star.Assists}도움", 16f, TextColor, true);
            RxLabel(RxLine(profile, RxRow), $"시즌 공격 포인트당 {A3Money(star.Fee / star.Points)}", 14f, SeasonGold, true);
        }

        // The ledger, axes, and cost per goal involvement all use the same raw pound values.
        private void A3DealChart(VisualElement area, A3DealView[] incoming)
        {
            if (!_absolute) return;
            var points = incoming.Where(t => t.Fee.HasValue && t.Rating.HasValue)
                .OrderByDescending(t => t.Rating).ToArray();
            if (points.Length < 2) return;
            double max = points.Max(t => t.Fee.Value);
            if (max <= 0) return;
            double bottom = Math.Max(0d, Math.Floor(points[^1].Rating.Value * 2d) / 2d - .25d);
            double top = Math.Min(10d, Math.Ceiling(points[0].Rating.Value * 2d) / 2d + .25d);
            if (_a3Rec != null)   // recap-draw-v5: every dot, names where they do not crowd (as below)
            {
                var named = new List<(float X, float Y)>();
                var dots = points.Select(t =>
                {
                    float px = (float)(t.Fee.Value / max), py = (float)((t.Rating.Value - bottom) / (top - bottom));
                    bool say = named.Count < 6 && !named.Any(q => Math.Abs(q.X - px) < .22f && Math.Abs(q.Y - py) < .2f);
                    if (say) named.Add((px, py));
                    return (px, py, -1, say ? t.Deal.Player : null);
                }).ToArray();
                A3RecAdd(area, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Scatter, Title = "영입 이적료와 평점", Hint = points.Length + "명", Dots = dots,
                    Foot = "이적료  0 ~ " + A3Money(max), FootRight = $"평점  {bottom:0.00} ~ {top:0.00}",
                });
                return;
            }
            var card = RxCard(area, "영입 이적료와 평점", RxGap, points.Length + "명");
            var graph = RxLine(card, RxWide ? 122f : 94f);
            graph.style.backgroundColor = new StyleColor(RxSurface.TabBg);
            for (int i = 1; i <= 3; i++)
            {
                var rule = new VisualElement { pickingMode = PickingMode.Ignore };
                rule.style.position = new StyleEnum<Position>(Position.Absolute);
                rule.style.top = new StyleLength(Length.Percent(i * 25f));
                rule.style.width = new StyleLength(Length.Percent(100f));
                rule.style.height = new StyleLength(RxUnit(1f));
                rule.style.backgroundColor = new StyleColor(RxSurface.CardBorder);
                graph.Add(rule);
            }
            // Keep nearby points separate from text. The ledger always carries every full name.
            var tags = new List<(float X, float Y)>();
            foreach (var item in points)
            {
                float x = 2f + 94f * (float)(item.Fee.Value / max);
                float y = 4f + 85f * (float)((top - item.Rating.Value) / (top - bottom));
                var dot = new VisualElement { pickingMode = PickingMode.Ignore };
                dot.style.position = new StyleEnum<Position>(Position.Absolute);
                dot.style.left = new StyleLength(Length.Percent(x));
                dot.style.top = new StyleLength(Length.Percent(y));
                dot.style.width = dot.style.height = new StyleLength(RxUnit(8f));
                dot.style.backgroundColor = new StyleColor(SeasonGold);
                Round(dot, RxUnit(4f));
                graph.Add(dot);
                if (A3Columns < 3 || tags.Count >= 6) continue;
                float labelX = x > 77f ? x - 22f : x + 2.8f;
                if (tags.Any(p => Math.Abs(labelX - p.X) < 22f && Math.Abs(y - p.Y) < 20f)) continue;
                var text = RxLabel(graph, item.Deal.Player, 14f, TextColor, true, 0f, x > 77f);
                text.style.position = new StyleEnum<Position>(Position.Absolute);
                text.style.left = new StyleLength(Length.Percent(labelX));
                text.style.top = new StyleLength(Length.Percent(Math.Clamp(y - 5f, 0f, 79f)));
                text.style.width = new StyleLength(Length.Percent(21f));
                tags.Add((labelX, y));
            }
            RxPair(card, "이적료  0 ~ " + A3Money(max), $"평점  {bottom:0.00} ~ {top:0.00}", 0);
        }

        private void A3Budgets(VisualElement panel, bool finances)
        {
            if (!finances) return;
            var d = Rx.Data;
            var funds = new (string Label, double? Current, double? Total)[]
            {
                ("이적 잔여 / 시작", d.TransferBudget, d.TransferBudgetStart),
                ("주급 사용 / 한도", d.WeeklyWages, d.WeeklyWageBudget)
            };
            var live = funds.Where(x => A3Money(x.Current) != null || A3Money(x.Total) != null).ToArray();
            if (live.Sum(x => (A3Money(x.Current) != null ? 1 : 0) + (A3Money(x.Total) != null ? 1 : 0)) < 2) return;
            if (_a3Rec != null)   // recap-draw-v5
            {
                var items = new List<(char, string, string, float, bool)>();
                foreach (var item in live)
                {
                    string a = A3Money(item.Current), b = A3Money(item.Total);
                    var parts = item.Label.Split('/');
                    bool both = a != null && b != null, scaled = both && item.Total > 0;
                    double share = scaled ? item.Current.Value / item.Total.Value : 0;
                    items.Add(('p', both ? item.Label : b == null ? parts[0].Trim() : parts[0].Split(' ')[0] + " " + parts[1].Trim(), scaled ? share.ToString("0.#%") : null, 0f, true));
                    items.Add(('t', both ? a + " / " + b : a ?? b, null, 0f, false));
                    if (scaled) items.Add(('b', null, null, (float)Math.Clamp(share, 0d, 1d), true));
                }
                A3RecAdd(panel, new BoardArt.PageBox { Kind = BoardArt.BoxKind.Lines, Title = "구단 예산", Hint = A3MoneyUnit, Items = items.ToArray() });
                return;
            }
            var card = RxCard(panel, "구단 예산", RxGap, A3MoneyUnit);
            foreach (var item in live)
            {
                var a = A3Money(item.Current);
                var b = A3Money(item.Total);
                var label = item.Label.Split('/');
                var row = RxLine(card, RxRow);
                bool pair = a != null && b != null;
                string title = pair ? item.Label : b == null ? label[0].Trim() : label[0].Split(' ')[0] + " " + label[1].Trim();
                RxLabel(row, title, 14f, DimColor, true);
                bool scaled = pair && item.Total > 0;
                double share = scaled ? item.Current.Value / item.Total.Value : 0;
                if (scaled) RxLabel(row, share.ToString("0.#%"), 16f, SeasonGold, true, .62f, true);
                RxLabel(RxLine(card, RxRow), pair ? a + " / " + b : a ?? b, 16f, TextColor, true);
                if (scaled) RxBar(RxLine(card, 6f), (float)Math.Clamp(share, 0d, 1d), SeasonGold, 6f);
            }
        }

        private void A3MonthlyMoney(VisualElement panel, A3DealView[] all)
        {
            var months = all.Where(t => t.Deal.Date.HasValue && t.Fee.HasValue)
                .GroupBy(t => t.Deal.Date.Value.ToString("yyyy.MM", CultureInfo.InvariantCulture))
                .Select(g => (Month: g.Key, Net: g.Sum(t => t.Incoming ? t.Fee.Value : -t.Fee.Value)))
                .OrderByDescending(x => x.Month).Take(RxWide ? 6 : 4).Reverse().ToArray();
            if (months.Length < 2) return;
            double max = months.Max(x => Math.Abs(x.Net));
            if (_a3Rec != null)   // recap-draw-v5
            {
                A3RecAdd(panel, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Lines, Title = "월별 순지출", Hint = A3MoneyUnit,
                    Items = months.Select(m => ('m', m.Month, (m.Net < 0 ? "수입 " : m.Net > 0 ? "지출 " : "") + A3Money(Math.Abs(m.Net)),
                        max > 0 ? (float)(Math.Abs(m.Net) / max) : 0f, m.Net >= 0)).ToArray(),
                });
                return;
            }
            var card = RxCard(panel, "월별 순지출", RxGap, A3MoneyUnit);
            foreach (var month in months)
            {
                var row = RxLine(card, RxRow);
                var tone = month.Net < 0 ? DimColor : SeasonGold;
                RxLabel(row, month.Month, 14f, DimColor, false, .9f);
                if (max > 0) RxBar(RxStack(row, .9f), (float)(Math.Abs(month.Net) / max), tone, 7f);
                string action = month.Net < 0 ? "수입 " : month.Net > 0 ? "지출 " : "";
                RxLabel(row, action + A3Money(Math.Abs(month.Net)), 14f, tone, true, 1.25f, true);
            }
        }

        private void A3YearMoney(VisualElement area, bool finances)
        {
            if (!finances) return;
            var d = Rx.Data;
            string Change(double? current, double? past)
            {
                if (!d.ReadyForFinalReview || A3Money(current) == null || A3Money(past) == null) return null;
                double diff = current.Value - past.Value;
                return (diff < 0 ? "▼ " : diff > 0 ? "▲ " : "") + A3Money(Math.Abs(diff));
            }
            A3Table(area, "시즌 회계", new[] { "구분", "금액", "전년 대비" },
                new[]
                {
                    new[] { "수입", A3Money(d.Income), Change(d.Income, d.PreviousIncome) },
                    new[] { "지출", A3Money(d.Expenditure), Change(d.Expenditure, d.PreviousExpenditure) },
                    new[] { "수지", A3Money(d.Income - d.Expenditure),
                        Change(d.Income - d.Expenditure, d.PreviousIncome - d.PreviousExpenditure) }
                }, 3, weights: new[] { .7f, 1f, 1.25f });
        }
    }
}
