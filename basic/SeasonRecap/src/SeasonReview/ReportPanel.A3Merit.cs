using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Runtime.CompilerServices;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // Do not hold the previous club or the previous save alive. Chapters 01
        // and 03 share one snapshot even after a resize or a page-cache eviction.
        private sealed class A3MeritBoard
        {
            internal readonly SeasonMerit Book;
            internal readonly IReadOnlyList<PlayerSeason> Squad;
            internal readonly Dictionary<PlayerSeason, MeritPlayer> ByPlayer;
            internal readonly Dictionary<string, MeritPlayer> ById;
            internal readonly MeritPlayer[] Loans, Leaders;
            internal readonly int[] Counts = new int[6];
            internal string Expanded;
            internal int Shape, FirstLoan, Slot = -1;
            internal bool ScoreMode;

            internal readonly SeasonData Snap;   // v14: the read and stats this board was scored from
            internal readonly string Stats;

            internal A3MeritBoard(RecapRcx owner)
            {
                var data = owner.Data;
                // v14 (PC c903ebfa: Beadle 86 in the app, 80 here; Stansfield 62 C, 83 A 15 s later): score with exactly what the
                // app's /api/season-merit uses when that read is this recap's save, club, season and day; the players are then
                // matched back to this recap's rows by FM id, else by name. Otherwise this recap's own read with the stats of its day.
                var (snap, stats) = LiveHub.MeritInputs();
                bool same = snap != null && snap.Club == data.Club && snap.Season == data.Season && (snap.Career ?? "") == (data.Career ?? "") &&
                    snap.Date?.Date == data.Date?.Date;
                Snap = same ? snap : null;
                Stats = same ? stats : LiveHub.StatsFor(data.Date);
                Book = SeasonMerit.For(same ? snap : data, Stats);
                if (same && !ReferenceEquals(snap, data))
                {
                    var byId = data.Players.Where(p => p?.PersonId != null).GroupBy(p => p.PersonId.Value).Where(g => g.Count() == 1).ToDictionary(g => g.Key, g => g.First());
                    var byName = data.Players.Where(p => !string.IsNullOrEmpty(p?.Name)).GroupBy(p => p.Name, StringComparer.Ordinal).Where(g => g.Count() == 1).ToDictionary(g => g.Key, g => g.First(), StringComparer.Ordinal);
                    foreach (var p in Book.Players)
                        if (p.Source != null)
                            p.Source = p.Source.PersonId is uint id && byId.TryGetValue(id, out var mine) ? mine :
                                p.Source.Name != null && byName.TryGetValue(p.Source.Name, out var named) ? named : null;
                }
                ById = Book.Players.ToDictionary(p => p.Id, StringComparer.Ordinal);
                ByPlayer = Book.Players.Where(p => !p.Loan && p.Source != null).GroupBy(p => p.Source).ToDictionary(g => g.Key, g => g.First());
                Squad = ByPlayer.Keys.ToArray();
                Loans = Book.Players.Where(p => p.Loan)
                    .OrderByDescending(p => p.Score).ThenBy(p => p.Name, StringComparer.Ordinal).ToArray();
                var assessed = Book.Players.Where(p => !p.Loan && p.Score.HasValue && !string.IsNullOrEmpty(p.Grade)).ToArray();   // v16: players out on loan are not in the squad table (25 vs 22), like the app
                foreach (var player in assessed)
                {
                    int index = "SABCDF".IndexOf(player.Grade[0]);
                    if (index >= 0) Counts[index]++;
                }
                Leaders = assessed.OrderByDescending(p => p.Score).ThenBy(p => p.Name, StringComparer.Ordinal)
                    .ThenBy(p => p.Id, StringComparer.Ordinal).Take(3).ToArray();
            }
        }

        private readonly ConditionalWeakTable<RecapRcx, A3MeritBoard> _a3Evaluations = new();
        private A3MeritBoard A3Evaluation
        {
            get
            {
                var owner = Rx;
                if (_a3Evaluations.TryGetValue(owner, out var existing))
                {
                    // v14: a board scored before the stats (or a newer read of the same day) arrived is scored again, keeping its picks
                    if (LiveMatch.LiveNow || !A3MeritStale(owner, existing)) return existing;
                    _a3Evaluations.Remove(owner);
                    var fresh = _a3Evaluations.GetValue(owner, key => new A3MeritBoard(key));
                    fresh.Expanded = existing.Expanded; fresh.Shape = existing.Shape; fresh.FirstLoan = existing.FirstLoan; fresh.Slot = existing.Slot; fresh.ScoreMode = existing.ScoreMode;
                    return fresh;
                }
                // A manual panel open must not trigger the optimizer during a match.
                return LiveMatch.LiveNow ? null : _a3Evaluations.GetValue(owner, key => new A3MeritBoard(key));
            }
        }
        private static bool A3MeritStale(RecapRcx owner, A3MeritBoard board)
        {
            var data = owner.Data;
            var (snap, stats) = LiveHub.MeritInputs();
            bool same = snap != null && snap.Club == data.Club && snap.Season == data.Season && (snap.Career ?? "") == (data.Career ?? "") &&
                snap.Date?.Date == data.Date?.Date;
            return same ? !ReferenceEquals(snap, board.Snap) || !ReferenceEquals(stats, board.Stats)
                : board.Snap != null || !ReferenceEquals(LiveHub.StatsFor(data.Date), board.Stats);
        }

        // 34 reference units at 1280 become 30 physical pixels.
        private float A3MeritRow => RxSmall ? 34f : 32f;
        private static string A3MeritNumber(double value) => value.ToString("0.#", CultureInfo.InvariantCulture);
        private static string A3MeritScore(MeritPlayer p) => p.Score?.ToString(CultureInfo.InvariantCulture) ?? "—";

        private Color A3GradeColor(string grade)
        {
            if (string.IsNullOrEmpty(grade)) return DimColor;
            bool paper = RxSurface.Light;
            return grade[0] switch
            {
                'S' => SeasonGold,
                'A' => paper ? new Color(.20f, .30f, .42f) : new Color(.79f, .85f, .94f),
                'B' => paper ? new Color(.50f, .25f, .10f) : new Color(.93f, .69f, .48f),
                'C' => Color.Lerp(TextColor, DimColor, .40f),
                _ => DimColor
            };
        }

        private void A3TopGrades(VisualElement host)
        {
            var review = A3Evaluation;
            if (review == null || review.Leaders.Length == 0) return;
            var line = RxLine(host, A3MeritRow, RxGap);
            line.style.backgroundColor = new StyleColor(RxSurface.TitleBg);
            Pad(line, RxUnit(10f), 0f);
            A3Mark(line);
            RxLabel(line, "이번 시즌 최고 등급 " + review.Leaders.Length + "명",
                14f, SeasonGold, true, RxWidth < 760f ? 1.7f : 0f);
            foreach (var p in review.Leaders)
            {
                var key = RxLine(line, A3MeritRow);
                SeasonShare(key, 1f);
                key.style.marginLeft = new StyleLength(RxUnit(RxGap));
                if (RxWidth >= 960f) A3PlayerFace(key, p.Source, 24f, name: p.Name);
                var name = RxLabel(key, p.Name, 16f, TextColor, true);
                name.tooltip = p.Name;
                var ink = A3GradeColor(p.Grade);
                RxLabel(key, p.Grade + (RxWidth >= 820f ? "   " + A3MeritScore(p) + "점" : ""),
                    14f, ink, true, 0f, true);
            }
            if (review.Book.Pending && RxWidth >= 940f)
                RxLabel(line, "    진행 중", 14f, DimColor, false, 0f);
        }

        private void A3GradeCounts(VisualElement tile, A3MeritBoard review)
        {
            var top = RxLine(tile, 20f);
            RxLabel(top, "등급 분포", 14f, TextColor, true);
            if (review.Book.Pending) RxLabel(top, "진행 중", 14f, SeasonGold, false, 0f, true);
            if (review.Leaders.Length == 0)
            {
                RxLabel(RxLine(tile, 32f), "평가 기록 없음", 14f, DimColor);
                return;
            }
            for (int r = 0; r < 2; r++)
            {
                var row = RxLine(tile, 23f);
                for (int k = 3 * r; k < 3 * r + 3; k++)
                {
                    string grade = "SABCDF"[k].ToString();
                    RxLabel(row, grade + " " + review.Counts[k], 14f, A3GradeColor(grade), true);
                }
            }
        }

        private void A3OrderBy(A3RosterKey key)
        {
            _a3Ascending = _a3RosterKey == key && !_a3Ascending;
            _a3RosterKey = key;
            _a3FirstPlayer = 0;
            RxRefresh();
        }

        private void A3ScoreHeader(VisualElement row, bool meter)
        {
            if (meter) RxFixed(RxLine(row), 50f);
            void Sort(string title, A3RosterKey key)
            {
                bool chosen = _a3RosterKey == key;
                var cell = RxLine(row, 24f);
                SeasonShare(cell, 1f);
                RxLabel(cell, title + (chosen ? _a3Ascending ? " ▲" : " ▼" : ""),
                    14f, chosen ? SeasonGold : TextColor, true, 1f, true);
                RxAction(cell, () => A3OrderBy(key));
            }
            Sort("점수", A3RosterKey.Score);
            Sort("등급", A3RosterKey.Grade);
        }

        private void A3ScoreCells(VisualElement row, MeritPlayer p)
        {
            var ink = A3GradeColor(p.Grade);
            RxLabel(row, A3MeritScore(p), 16f, p.Score.HasValue ? TextColor : DimColor, true, 1f, true);
            RxLabel(row, p.Score.HasValue ? p.Grade : "—", 16f, ink, true, 1f, true);
        }

        private void A3ChooseProfile(PlayerSeason player)
        {
            if (_a3Evaluations.TryGetValue(Rx, out var board)) board.Expanded = null;
            RcxChoosePlayer(player);
        }

        private void A3MeritPick(A3MeritBoard review, MeritPlayer player)
        {
            review.Expanded = review.Expanded == player.Id ? null : player.Id;
            if (player.Loan) RxRefresh();
            else RcxChoosePlayer(player.Source);
        }

        private void A3MeritDetail(VisualElement host, A3MeritBoard review, MeritPlayer player)
        {
            if (review.Expanded != player.Id) return;
            var card = RxCard(host);
            A3Mark(card);
            var heading = RxLine(card, A3MeritRow);
            var ink = A3GradeColor(player.Grade);
            string name = "시즌 평가   " + player.Name;
            if (!string.IsNullOrWhiteSpace(player.Group)) name += "  ·  " + player.Group;
            RxLabel(heading, name, 16f, TextColor, true).tooltip = name;
            if (review.Book.Pending) RxLabel(heading, "진행 중    ", 14f, DimColor, false, 0f);
            if (player.Score.HasValue)
                RxLabel(heading, A3MeritScore(player) + "점  " + player.Grade + "   ", 18f, ink, true, 0f);
            RxButton(heading, "접기", () => A3MeritPick(review, player));
            if (player.Score.HasValue)
            {
                RxLabel(RxLine(card, 26f), "왜 이 등급?", 16f, SeasonGold, true);
                void Parts(VisualElement area)
                {
                    var head = RxLedgerLine(area, -1, false, 28f);
                    RxLabel(head, "각 항목의 점수", 14f, DimColor, true);
                    RxLabel(head, "획득 / 배점", 14f, DimColor, false, 0f, true);
                    int i = 0;
                    foreach (var part in player.Parts)
                    {
                        if (!(part.Max > 0)) continue;
                        var line = RxLedgerLine(area, i++, false, A3MeritRow);
                        RxLabel(line, part.Label, 14f, TextColor, true, 1.8f).tooltip = part.Label;
                        var track = RxLine(line, 12f);
                        SeasonShare(track, 1f);
                        RxBar(track, (float)(part.Value / part.Max), ink, 7f);
                        var value = RxLabel(line, A3MeritNumber(part.Value) + " / " + A3MeritNumber(part.Max),
                            14f, TextColor, true, 0f, true);
                        RxFixed(value, 103f);
                    }
                }
                void Metrics(VisualElement area)
                {
                    if (player.Metrics.Length == 0) return;
                    void Row(int index, string label, string actual, string benchmark, string score)
                    {
                        bool head = index < 0;
                        var row = RxLedgerLine(area, index, false, head ? 28f : A3MeritRow);
                        void Cell(string text, float weight, bool end, bool strong = false)
                        {
                            var item = RxLabel(row, text, 14f, head ? DimColor : strong ? ink : TextColor,
                                head || strong, weight, end);
                            item.tooltip = text;
                        }
                        Cell(label, 1.3f, false);
                        Cell(actual, 1f, true);
                        Cell(benchmark, 2.4f, true);
                        Cell(score, .74f, true, true);
                    }
                    Row(-1, "개인 기록", "실제", "비교 기준", "점수");
                    int i = 0;
                    foreach (var metric in player.Metrics)
                        Row(i++, metric.Label, metric.Actual, metric.Benchmark, A3MeritNumber(metric.Value));
                }
                // The roster occupies about 61 percent of the page. Stack in
                // narrow windows so the benchmark column remains legible.
                if ((player.Loan ? RxWidth : RxWidth * .60f) >= 805f && player.Metrics.Length > 0)
                    A3Grid(card, (1f, Parts), (1.55f, Metrics));
                else
                {
                    Parts(card);
                    Metrics(card);
                }
            }
            var reasons = player.Reasons;
            if (!player.Score.HasValue && reasons.Length == 0)
                reasons = new[] { player.Loan && !A3LoanRecords(player) ? "임대 구단 기록 없음" :
                    "점수를 매길 수 있는 출전 시간이나 경기 기록이 없습니다." };
            foreach (string reason in reasons)
            {
                var line = RxLabel(card, reason, 14f, TextColor, false, 0f);
                line.style.marginTop = new StyleLength(RxUnit(5f));
                if (_wrap) line.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
                line.tooltip = reason;
            }
        }

        private static bool A3LoanRecords(MeritPlayer p) =>
            p.Apps.HasValue || p.Rating.HasValue || p.Goals.HasValue || p.Assists.HasValue;

        private void A3Loans(VisualElement host, A3MeritBoard review)
        {
            var loans = review.Loans;
            if (loans.Length == 0) return;
            var card = RxCard(host, null, host.childCount > 0 ? RxGap : 0f);
            var top = RxLine(card, RxRow);
            RxLabel(top, "임대 간 선수   /   " + loans.Length + "명", 18f, TextColor, true);
            int size = RxWide ? loans.Length : A3Rows;
            if (loans.Length <= size || review.FirstLoan >= loans.Length) review.FirstLoan = 0;
            A3PageKeys(top, review.FirstLoan, loans.Length, size, index => review.FirstLoan = index);
            bool compact = RxWidth < 780f;
            var header = RxLedgerLine(card, -1, false, 28f);
            void TextCell(VisualElement row, string s, float weight, bool numeric, bool heading = false)
            {
                string value = string.IsNullOrWhiteSpace(s) ? "—" : s;
                var label = RxLabel(row, value, heading || compact ? 14f : 16f,
                    heading || value == "—" ? DimColor : TextColor, heading, weight, numeric);
                label.tooltip = value;
            }
            void Head(string text, float weight, bool numeric = false) => TextCell(header, text, weight, numeric, true);
            if (!compact) RxFixed(RxLine(header), 28f);
            Head("선수", 2.8f);
            Head(compact ? "구단 / 리그" : "임대 구단", 2.5f);
            if (!compact) Head("리그", 2.5f);
            Head("출전", 1f, true);
            Head("평점", 1f, true);
            Head("골 / 도움", 1.6f, true);
            var headers = RxLine(header, 24f);
            RxFixed(headers, 108f);
            TextCell(headers, "점수", 1f, true, true);
            TextCell(headers, "등급", 1f, true, true);
            for (int i = review.FirstLoan; i < Math.Min(loans.Length, review.FirstLoan + size); i++)
            {
                var p = loans[i];
                var row = RxLedgerLine(card, i, review.Expanded == p.Id, A3MeritRow);
                if (!compact) A3PlayerFace(row, p.Source, 24f, name: p.Name);
                TextCell(row, p.Name, 2.8f, false);
                if (compact)
                    TextCell(row, string.Join(" / ", new[] { p.Club, p.League }.Where(A3UsableName)), 2.5f, false);
                else
                {
                    TextCell(row, p.Club, 2.5f, false);
                    TextCell(row, p.League, 2.5f, false);
                }
                if (!A3LoanRecords(p)) TextCell(row, "기록 없음", 3.6f, true);
                else
                {
                    TextCell(row, p.Apps?.ToString(), 1f, true);
                    TextCell(row, A3PlayerRate(p.Rating), 1f, true);
                    TextCell(row, (p.Goals?.ToString() ?? "—") + " / " + (p.Assists?.ToString() ?? "—"), 1.6f, true);
                }
                var scores = RxLine(row, 24f);
                RxFixed(scores, 108f);
                A3ScoreCells(scores, p);
                RxAction(row, () => A3MeritPick(review, p));
                A3MeritDetail(card, review, p);
            }
        }

        private void A3ElevenModes(VisualElement host, A3MeritBoard review)
        {
            var shapes = review.Book.Shapes;
            if (shapes.Length > 0)
            {
                var mode = RxLine(host, RxRow);
                void Show(bool scored)
                {
                    if (review.ScoreMode == scored) return;
                    review.ScoreMode = scored;
                    RxRefresh();
                }
                RxButton(mode, "결산 베스트 11", () => Show(false), !review.ScoreMode, 1f);
                RxButton(mode, "점수 베스트 11", () => Show(true), review.ScoreMode, 1f);
                if (review.ScoreMode)
                {
                    A3ScorePitch(host, review);
                    return;
                }
            }
            int before = host.childCount;
            A3BestEleven(host, review.Squad);
            if (before == host.childCount && shapes.Length > 0)
                RxLabel(RxLine(host, A3MeritRow), "아직 결산 선발 기록이 없습니다.", 14f, DimColor);
        }

        private void A3ScorePitch(VisualElement host, A3MeritBoard review)
        {
            var shapes = review.Book.Shapes;
            int index = Math.Clamp(review.Shape, 0, shapes.Length - 1);
            var xi = shapes[index];
            var card = RxCard(host, null, RxGap);
            var heading = RxLine(card, A3MeritRow);
            RxLabel(heading, xi.Name + "   " + xi.Total + "점", 18f, SeasonGold, true);
            RxLabel(heading, (index == 0 ? "최고점  ·  " : "") + xi.Filled + " / 11명",
                14f, DimColor, false, 0f, true);
            int across = A3Columns == 2 && RxWidth < 1060f ? 2 : 3;
            for (int start = 0; start < shapes.Length; start += across)
            {
                var row = RxLine(card, RxRow, 3f);
                for (int i = start; i < Math.Min(shapes.Length, start + across); i++)
                {
                    int next = i;
                    RxButton(row, shapes[i].Name + "   " + shapes[i].Total, () =>
                    {
                        if (next == review.Shape) return;
                        review.Shape = next;
                        review.Slot = -1;
                        RxRefresh();
                    }, next == index, 1f);
                }
            }

            // Keep unresolved slots on the field. The shape is defined by the
            // slots, never by how many players we happened to match that day.
            var slots = xi.Slots;
            var assigned = new HashSet<string>(StringComparer.Ordinal);
            if (slots.Length != 11 || slots.Any(s => s == null || s.Row < 0 || s.Row > 5 || s.Col < 0 || s.Col > 4 ||
                    s.Id != null && (!review.ById.TryGetValue(s.Id, out var p) || p.Loan ||
                        !p.Score.HasValue || !assigned.Add(s.Id))) ||
                assigned.Count != xi.Filled || slots.Count(s => s.Row == 0 && s.Role == "GK") != 1 ||
                slots.Count(s => s.Row == 0) != 1 || slots.Select(s => (s.Row, s.Col)).Distinct().Count() != 11)
            {
                RxLabel(RxLine(card, A3MeritRow), "선발 배치를 확인할 수 없습니다.", 14f, DimColor);
                return;
            }
            var lines = slots.Select((slot, at) => (slot, at)).GroupBy(t => t.slot.Row).OrderBy(g => g.Key)
                .Select(g => g.OrderBy(t => t.slot.Col).ToArray()).ToArray();
            int deepest = lines.Max(t => t.Length);
            if (A3Columns >= 2 && deepest <= 5 && A3PitchLane(lines.Length) >= 92f)
            {
                // xi-grass-v1: the same pitch as 결산 베스트 11; the pill says the position and the score.
                var lanes = A3Grass(card, lines.Length, deepest, out float height, out float fieldHeight);
                static int Middle((MeritSlot slot, int at)[] line, int col)
                {
                    var mid = line.Where(t => Formations.Read(t.slot.Role) is not { Wide: true }).Select(t => t.slot.Col).ToList(); int k = mid.IndexOf(col);
                    return mid.Count == 2 ? k * 2 - 1 : mid.Count == 3 ? k - 1 : 0;
                }
                List<Formations.Seat<(MeritSlot slot, int at)>> seats = null;
                for (int i = 0; i < lines.Length; i++)
                    for (int j = 0; j < lines[i].Length; j++)
                    {
                        if (j == 0) seats = Formations.Rows(lines[i], t => t.slot.Role is null ? null : Formations.Read(t.slot.Role) is { } s ? s with
                        {
                            Line = 3, WingBack = false,   // one line of ours can hold a holder and two midfielders: FM's columns, in one row
                            Side = s.Wide ? s.Side : Middle(lines[i], t.slot.Col)
                        } : null)[0].Men;
                        var (slot, at) = lines[i][j];
                        var player = slot.Id == null ? null : review.ById[slot.Id];
                        // On the grass in every look, so the paper looks' dark grade inks are not used here.
                        var ink = player == null || string.IsNullOrEmpty(player.Grade) ? new Color(.72f, .76f, .74f) : player.Grade[0] switch
                        {
                            'S' => new Color(.95f, .69f, .20f), 'A' => new Color(.79f, .85f, .94f),
                            'B' => new Color(.93f, .69f, .48f), _ => new Color(.72f, .76f, .74f)
                        };
                        var tile = A3GrassSpot(lanes[i], player == null ? "빈자리" : A3ShortName(player.Name),
                            player == null ? slot.Role : slot.Role + " " + A3MeritScore(player), ink, null, height,
                            A3PitchLane(lines.Length), review.Slot == at,
                            player == null ? null : clip => A3PlayerFace(clip, player.Source, 48f, name: player.Name));
                        tile.tooltip = slot.Role + "   " + (player?.Name ?? "빈자리");
                        A3GrassPlace(tile, (float)seats[j].X, slot.Role.StartsWith("WB", StringComparison.Ordinal) ||
                            slot.Role == "DM" && lines[i].Any(t => t.slot.Role == "MC"), j, lines[i].Length, height, fieldHeight);
                        RxAction(tile, () =>
                        {
                            review.Slot = review.Slot == at ? -1 : at;
                            RxRefresh();
                        });
                    }
            }
            else
            {
                var pitch = RxLine(card, Math.Max(4, deepest) * (A3MeritRow + 5f), 6f);
                for (int i = 0; i < lines.Length; i++)
                {
                    var lane = RxStack(pitch);
                    lane.style.alignSelf = new StyleEnum<Align>(Align.Stretch);
                    lane.style.justifyContent = new StyleEnum<Justify>(Justify.SpaceEvenly);
                    lane.style.backgroundColor = new StyleColor(i % 2 == 0 ? PitchStripeA : PitchStripeB);
                    foreach (var (slot, at) in lines[i])
                    {
                        var player = slot.Id == null ? null : review.ById[slot.Id];
                        var strip = RxLine(lane, A3MeritRow);
                        bool chosen = review.Slot == at;
                        strip.style.marginRight = new StyleLength(RxUnit(3f));
                        strip.style.backgroundColor = new StyleColor(chosen ?
                            Color.Lerp(RxSurface.TitleBg, SeasonGold, .18f) : RxSurface.TitleBg);
                        if (chosen) A3Mark(strip);
                        if (player != null && RxWidth >= lines.Length * 325f)
                            A3PlayerFace(strip, player.Source, 24f);
                        var text = RxStack(strip, 1f, 3f);
                        var stat = RxLine(text, 16f);
                        RxLabel(stat, slot.Role, 14f, DimColor, true);
                        if (player != null) RxLabel(stat, A3MeritScore(player), 14f, A3GradeColor(player.Grade),
                            true, 0f, true);
                        RxLabel(RxLine(text, 16f), player?.Name ?? "빈자리", 14f,
                            player == null ? DimColor : TextColor, true);
                        strip.tooltip = slot.Role + "   " + (player?.Name ?? "빈자리");
                        RxAction(strip, () =>
                        {
                            review.Slot = review.Slot == at ? -1 : at;
                            RxRefresh();
                        });
                    }
                }
            }
            if (review.Slot < 0 || review.Slot >= slots.Length)
            {
                RxLabel(RxLine(card, A3MeritRow), "자리를 누르면 점수순으로 후보를 볼 수 있어요.", 14f, DimColor);
                return;
            }
            var focus = slots[review.Slot];
            var candidates = focus.Candidates.Where(id => id != null && review.ById.ContainsKey(id)).Distinct()
                .Select(id => review.ById[id]).Where(p => p.Score.HasValue && !p.Loan)
                .OrderByDescending(p => p.Score).Take(3).ToArray();
            var caption = RxLine(card, A3MeritRow);
            RxLabel(caption, focus.Role + " 후보", 16f, TextColor, true);
            RxLabel(caption, candidates.Length == 0 ? "적합한 선수 없음" : "점수순", 14f, DimColor, false, 0f);
            for (int i = 0; i < candidates.Length; i++)
            {
                var p = candidates[i];
                var row = RxLedgerLine(card, i, p.Id == focus.Id, A3MeritRow);
                A3PlayerFace(row, p.Source);
                RxLabel(row, p.Name, 16f, TextColor, true).tooltip = p.Name;
                if (p.Id == focus.Id) RxLabel(row, "선발", 14f, SeasonGold, true, 0f);
                var scores = RxLine(row, 24f);
                RxFixed(scores, 108f);
                A3ScoreCells(scores, p);
            }
        }
    }
}
