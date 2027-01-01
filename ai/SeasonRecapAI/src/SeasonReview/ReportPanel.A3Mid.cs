using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // mid-recap-v1 (jacob 12-23, picked "이대로 만들기"): the half-season recap has four chapters of its own in place of the
    // season's seven, shown by itself around the turn of the season and one button away before that. The frame, tiles, cards
    // and colours are the A3 deck's; the sums are MidRecap's. A card without data is not drawn.
    internal sealed partial class ReportPanel
    {
        private bool _a3Mid;
        private bool _midOriginal;
        private bool? _a3MidPick;
        private bool _a3MidAllIn;
        private bool _a3ToTop;              // the next drawing starts at the top of its page
        private SeasonData _a3MidReadFor;   // read-wait-v1: whose league reads the page waits for, and until when it says so
        private float _a3MidReadEnd, _a3MidLook;
        private bool _a3MidLack, _a3MidSaid, _a3MidHadLab, _a3MidHadStats;
        private VisualElement _a3MidMain; // the row of columns of the chapter being drawn
        private int A3Count => _a3Mid ? MidRecap.Chapters : RxContentsPage;
        private string[] A3PartsNow => _a3Mid ? A3MidParts[Math.Clamp(_rxIndex, 0, MidRecap.Chapters - 1)] : A3Parts[_rxIndex];
        // Where the window is tall, the small boxes that found no place in the columns make a row under them.
        private bool A3MidUnder => A3Columns >= 3 && RxHeight >= 1040f;
        private static string A3MidSplit(A3Race race) =>
            race.Split == null ? null : "홈 " + race.Remaining.Count(m => m.Home) + " · 원정 " + race.Remaining.Count(m => !m.Home);
        private int A3Turn(int direction) => Math.Clamp(_rxIndex + Math.Sign(direction), 0, A3Count - 1);
        private int A3Icon(int page) => _a3Mid ? A3MidIcons[page] : page;

        private static readonly int[] A3MidIcons = { 0, 6, 3, 1 };
        private static readonly string[] A3MidNames = { "전반기", "후반기", "겨울 이적시장", "표 더 보기" };
        private static readonly string[][] A3MidParts =
        {
            new[] { "now", "timeline", "league", "players", "lineup" },
            new[] { "league", "timeline", "injuries" },
            new[] { "transfers", "finances", "players" },
            new[] { "now", "timeline", "league", "players", "lineup", "injuries", "youth", "transfers", "finances" }
        };

        // read-wait-v1 (PC 01-02: the first page came without its graph and with three of its seven rows; a walk to another chapter filled
        // them): the league's fixture lists and team stats are read after the season. The page says so for a while, and draws itself
        // again once when one of them lands. Nothing is read from here, and the look costs two checks a second while the page is open.
        private bool A3MidReading()
        {
            _a3MidLack = true;
            if (!ReferenceEquals(_a3MidReadFor, Rx.Data)) { _a3MidReadFor = Rx.Data; _a3MidReadEnd = Time.realtimeSinceStartup + 90f; }
            if (_a3MidHadLab && _a3MidHadStats || Time.realtimeSinceStartup >= _a3MidReadEnd) return false;
            return _a3MidSaid = true;
        }

        private void A3MidTick()
        {
            if (!_a3MidLack || Time.realtimeSinceStartup < _a3MidLook) return;
            _a3MidLook = Time.realtimeSinceStartup + .5f;
            if (!_a3Mid || Rx == null || _rxStage == null || _a3Pane != 0 || _rxPending != null || _rxMeasure || LiveMatch.LiveNow) return;
            if (!_a3MidHadLab && LivePublished.LabResults != null || !_a3MidHadStats && LiveHub.StatsFor(Rx.Data.Date) != null ||
                _a3MidSaid && Time.realtimeSinceStartup >= _a3MidReadEnd) RxQueue(RxRefresh);
        }

        // The left rail is narrow: the full name stays on the page itself.
        private string A3RailName(int page) => _a3Mid && page == 2 ? "이적시장" : RxNames[page];

        private string A3MidGoalText() => LiveSnapshot.LeagueGoal(Rx.Data);

        // Called by RxPrepare for every new or refreshed document, before the first view is drawn.
        private void A3MidPrepare(SeasonData data, bool sameSeason)
        {
            if (data == null) return; // a loading or error message keeps the page for the next read
            // A closed panel also forgets its document. The run-in key below owns the picks.
            if (!sameSeason) { _a3MidPick = null; _midOriginal = false; }
            bool mid = A3MidWanted(data);
            if (mid != _a3Mid)
            {
                _a3Mid = mid;
                Array.Clear(_a3Offsets, 0, _a3Offsets.Length);
                _rxIndex = 0;
            }
            if (_a3Mid)
                for (int i = 0; i < A3MidNames.Length; i++) RxNames[i] = A3MidNames[i];
            _rxIndex = Math.Clamp(_rxIndex, 0, A3Count - 1);
        }

        private void A3MidButton(VisualElement host, bool rail)
        {
            if (Rx?.Data == null || !_a3Mid && !MidRecap.Offered(Rx.Data)) return;
            RxButton(rail ? RxLine(host, RxRow, RxGap) : host, _a3Mid ? "시즌 결산 7장" : "중간 결산", () => A3MidSwitch(!_a3Mid), false, rail ? 1f : 0f);
        }

        private void A3MidChapter(VisualElement host, int index)
        {
            _a3MidMain = null;
            _a3MidLack = _a3MidSaid = false;
            _a3MidHadLab = LivePublished.LabResults != null;
            _a3MidHadStats = LiveHub.StatsFor(Rx.Data.Date) != null;
            // The former illustration stays one press away: its button is under the new page, and above the picture to come back.
            bool picture = index < 2 && RxWidth >= 900f && !_a3PaintBroken && !LiveMatch.LiveNow && _rxPixelsPerUnit > 0f;
            void Swap() => RxButton(RxLine(host), _midOriginal ? "눌러 보는 결산으로" : "그림으로 보기", () => { _midOriginal = !_midOriginal; _a3ToTop = true; RxRefresh(); });
            if (picture && _midOriginal) Swap();
            if ((index >= 2 || _midOriginal) && A3MidPainted(host, index)) return;
            switch (index)
            {
                case 0: A3MidHome(host); break;
                case 1: A3MidAhead(host); break;
                case 2: A3MidMarket(host); break;
                case 3: A3MidTables(host); break;
            }
            // Title and band only: say why, instead of an empty page.
            if (host.childCount <= 2)
            {
                A3MidText(RxCard(host, null, RxGap), Rx.Data.FixturesUnread ? "남은 일정을 읽는 중이에요. 다 읽으면 저절로 채워져요." : "이 장에 쓸 기록을 아직 읽지 못했어요. 경기를 더 치르면 채워져요.", 16f, TextColor);
                return;
            }
            var last = host.ElementAt(host.childCount - 1);
            if (picture && !_midOriginal) Swap();
            // The main row of boxes takes what is left of the window; a longer page scrolls as before.
            if (!_a3Rail || _rxRoot.layout.height is not > 200f) return;
            host.style.minHeight = new StyleLength(_rxRoot.layout.height - 2f);
            var end = _a3MidMain?.parent == host ? _a3MidMain : last;
            end.style.height = new StyleLength(StyleKeyword.Auto);
            end.style.flexGrow = new StyleFloat(1f);
        }

        private void A3MidHero(int chapter, string headline, string sub, PlayerSeason face = null) =>
            _a3Hero = new A3HeroText { Chapter = chapter, Tag = A3MidNames[_rxIndex],
                Headline = headline, Sub = sub, Face = face };

        // ---- shared pieces -------------------------------------------------------------------------

        // Its rows can grow, so every box of a column takes a part of the spare height.
        private VisualElement A3MidCard(VisualElement host, string title, string hint = null)
        {
            var card = RxCard(host, title, host.childCount == 0 ? 0f : RxGap, hint);
            card.style.flexGrow = new StyleFloat(1f);
            return card;
        }

        // mid-recap-v2 (jacob's screen 12-23): one man in "거의 못 뛴 선수" left two thirds of a column empty while three boxes
        // waited under the fold. Every box is drawn first and measured, then the columns are evened out: a column's last box
        // moves to a shorter one, and the small boxes fill what is left. Those that do not fit make one row underneath.
        private void A3MidBoard(VisualElement host, (float Weight, Action<VisualElement>[] Draw)[] columns, params Action<VisualElement>[] small)
        {
            var boxes = new List<(VisualElement Box, float Height, int Column, int Order)>();
            (VisualElement Box, float Height) Make(Action<VisualElement> draw)
            {
                var box = new VisualElement();
                box.style.minWidth = new StyleLength(0f);
                box.style.flexShrink = new StyleFloat(0f);
                draw(box);
                if (box.childCount > 0)
                {
                    // Spare height goes to the boxes whose rows can use it, not to a small table.
                    var card = box.ElementAt(box.childCount - 1);
                    if (card.style.flexGrow.value > 0f) box.style.flexGrow = new StyleFloat(4f);
                    card.style.flexGrow = new StyleFloat(1f);
                }
                float height = RxUnit(260f); // a middling box, should the styles not answer
                if (box.childCount > 0) Try(() => height = A3MidTall(box));
                return (box, box.childCount == 0 ? 0f : height);
            }
            int order = 0;
            for (int c = 0; c < columns.Length; c++)
                foreach (var draw in columns[c].Draw)
                {
                    var (box, height) = Make(draw);
                    if (height > 0f) boxes.Add((box, height, c, order++));
                }
            var rest = A3Columns == 1 ? new List<(VisualElement Box, float Height)>() : small.Select(Make).Where(x => x.Height > 0f).ToList();
            float gap = RxUnit(RxGap), room = RxUnit(RxHeight) - A3MidTall(host) - gap;
            int count = Math.Min(columns.Length, A3Columns);
            if (RxWidth >= 2000f && A3Columns == 4 && boxes.Sum(b => b.Height + gap) + rest.Sum(b => b.Height + gap) > 2.6f * room) count = 4;
            var tall = new float[count];
            for (int i = 0; i < boxes.Count; i++)
            {
                var b = boxes[i];
                if (b.Column >= count) { b.Column = Array.IndexOf(tall, tall.Min()); boxes[i] = b; }
                tall[b.Column] += b.Height + gap;
            }
            for (int turn = 0; turn < 8; turn++)
            {
                int from = Array.IndexOf(tall, tall.Max()), to = Array.IndexOf(tall, tall.Min());
                var movable = boxes.Where(b => b.Column == from).OrderBy(b => b.Order).Skip(1).ToArray();
                // The first box of a column is its subject and stays.
                var best = movable.Select(b => (Box: b, After: Math.Max(tall[from] - b.Height - gap, tall[to] + b.Height + gap)))
                    .Where(x => x.After < tall[from] - RxUnit(24f)).OrderBy(x => x.After).FirstOrDefault();
                if (best.Box.Box == null) break;
                int at = boxes.FindIndex(b => b.Box == best.Box.Box);
                var moved = boxes[at];
                moved.Column = to;
                boxes[at] = moved;
                tall[from] -= moved.Height + gap;
                tall[to] += moved.Height + gap;
            }
            void Fill(float limit)
            {
                foreach (var x in rest.OrderByDescending(x => x.Height).ToArray())
                {
                    int to = Array.IndexOf(tall, tall.Min());
                    if (tall[to] + x.Height > limit) continue;
                    boxes.Add((x.Box, x.Height, to, order++));
                    tall[to] += x.Height + gap;
                    rest.Remove(x);
                }
            }
            Fill(Math.Max(room, tall.Max()));
            if (rest.Count == 1 && A3MidUnder) Fill(float.MaxValue); // one box alone would be a very wide row
            int before = host.childCount;
            A3Grid(host, Enumerable.Range(0, count).Select(c => (c < columns.Length ? columns[c].Weight : .9f, (Action<VisualElement>)(p =>
            {
                foreach (var b in boxes.Where(b => b.Column == c).OrderBy(b => b.Order))
                {
                    if (p.childCount > 0) b.Box.style.marginTop = new StyleLength(gap);
                    p.Add(b.Box);
                }
            }))).ToArray());
            if (host.childCount > before) _a3MidMain = host.ElementAt(before);
            if (A3MidUnder && rest.Count > 0)
                A3Grid(host, rest.Select(x => (1f, (Action<VisualElement>)(p => p.Add(x.Box)))).ToArray());
        }

        // The height a box asks for, from its own styles: nothing is laid out yet when the columns are chosen.
        private static float A3MidTall(VisualElement e)
        {
            var s = e.style;
            static float Px(StyleLength x) => x.keyword == StyleKeyword.Undefined && x.value.unit == LengthUnit.Pixel ? x.value.value : 0f;
            float edge = Px(s.marginTop) + Px(s.marginBottom), inner = Px(s.paddingTop) + Px(s.paddingBottom);
            if (Px(s.height) > 0f) return Px(s.height) + edge;
            float content = 0f;
            bool row = s.flexDirection.keyword == StyleKeyword.Undefined && s.flexDirection.value is FlexDirection.Row or FlexDirection.RowReverse;
            for (int i = 0; i < e.childCount; i++)
            {
                float child = A3MidTall(e.ElementAt(i));
                content = row ? Math.Max(content, child) : content + child;
            }
            if (e.childCount == 0) content = Px(s.fontSize) * 1.45f;
            return Math.Max(Px(s.minHeight), content + inner) + edge;
        }

        // A line of text that is never lower than its letters: a fixed 22 units cut the feet of y and p.
        private VisualElement A3MidLine(VisualElement host, float height, float top = 0f)
        {
            var line = RxLine(host, height, top);
            line.style.height = new StyleLength(StyleKeyword.Auto);
            line.style.minHeight = new StyleLength(RxUnit(height));
            return line;
        }

        // A row that shares spare height with its neighbours instead of leaving a hole under the last one.
        private VisualElement A3MidRow(VisualElement card, float height)
        {
            var row = RxLine(card, height);
            row.style.height = new StyleLength(StyleKeyword.Auto);
            row.style.minHeight = new StyleLength(RxUnit(height));
            row.style.maxHeight = new StyleLength(RxUnit(height * 2.2f));
            row.style.flexGrow = new StyleFloat(1f);
            row.style.borderBottomColor = new StyleColor(Color.Lerp(RxSurface.TitleBg, RxSurface.CardBorder, .6f));
            row.style.borderBottomWidth = new StyleFloat(RxUnit(1f));
            Pad(row, RxUnit(4f), 0f);
            return row;
        }

        private VisualElement A3MidMan(VisualElement card, PlayerSeason player, string name, string note)
        {
            var row = A3MidRow(card, 46f);
            A3PlayerFace(row, player, 38f);
            var text = RxStack(row, 1.6f, 4f);
            RxLabel(A3MidLine(text, 22f), name ?? player?.Name, 16f, TextColor, true);
            if (A3Layout.Known(note)) RxLabel(A3MidLine(text, 20f), note, 14f, DimColor).tooltip = note;
            return row;
        }

        private void A3MidPill(VisualElement row, string text, Color back)
        {
            var pill = RxLabel(row, text, 14f, A3Ink, true, 0f);
            pill.style.backgroundColor = new StyleColor(back);
            pill.style.marginLeft = new StyleLength(RxUnit(8f));
            pill.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            Pad(pill, RxUnit(9f), RxUnit(1f));
            Round(pill, RxUnit(5f));
        }

        // Plain text that may take two lines; the row grows with it.
        private Label A3MidText(VisualElement host, string text, float size, Color ink, bool bold = false)
        {
            var label = RxLabel(RxLine(host), text, size, ink, bold);
            label.style.minHeight = new StyleLength(RxUnit(size + 6f));
            if (_wrap) label.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
            return label;
        }

        private static Color A3MidGrade(int quarter) => quarter switch
        {
            0 => A3Gold, 1 => A3Win, 2 => new Color(.50f, .70f, 1f), _ => new Color(.88f, .54f, .38f)
        };

        private Color A3MidLevel(int level) => level == 0 ? A3Loss : level == 1 ? A3Gold : A3Win;

        private sealed record A3MidSpot(PlayerSeason Player, string Name, string Note, Color Ring, float X);

        // Attack at the top, keeper at the bottom.
        private void A3MidPitch(VisualElement host, string title, string hint, A3MidSpot[][] lines, string foot)
        {
            if (lines.Length < 3) return;
            var card = A3MidCard(host, title, hint);
            var single = lines;
            lines = RxPairPivot(lines, s => s.X);
            float row = RxSmall ? 98f : 106f;
            for (int i = 0; i < lines.Length; i++)
            {
                var lane = RxLine(card, row);
                lane.style.height = new StyleLength(StyleKeyword.Auto);
                lane.style.minHeight = new StyleLength(RxUnit(row));
                lane.style.maxHeight = new StyleLength(RxUnit(row * 2f));
                lane.style.flexGrow = new StyleFloat(1f);
                lane.style.backgroundColor = new StyleColor(i % 2 == 0 ? PitchStripeA : PitchStripeB);
                if (i == lines.Length / 2)
                {
                    lane.style.borderTopColor = new StyleColor(PitchMarking);
                    lane.style.borderTopWidth = new StyleFloat(RxUnit(1f));
                }
                var men = lines[i].OrderBy(s => s.X).ToArray();
                var shift = RxSideShift(men.Select(s => s.X).ToArray());
                bool pivot = lines != single && men.Length == 2 && !single.Any(l => l.Contains(men[0]) && l.Contains(men[1]));
                bool lopsided = men.Length > 1 && shift.Any(s => s != 0f);
                for (int m = 0; m < men.Length; m++)
                {
                    var spot = men[m];
                    var box = RxStack(lane);
                    box.style.alignItems = new StyleEnum<Align>(Align.Center);
                    if (shift[m] != 0f) box.style.left = new StyleLength(Length.Percent(shift[m]));
                    // the holder of the pair stands half a step deeper, as on FM's tactics screen
                    if (pivot)
                    {
                        bool deep = Array.FindIndex(single, l => l.Contains(spot)) > Array.FindIndex(single, l => l.Contains(men[1 - m]));
                        if (deep) box.style.marginTop = new StyleLength(RxUnit(14f));
                        else box.style.marginBottom = new StyleLength(RxUnit(14f));
                    }
                    var ring = new VisualElement();
                    float side = RxUnit(52f);
                    ring.style.width = ring.style.height = new StyleLength(side);
                    ring.style.flexShrink = new StyleFloat(0f);
                    ring.style.alignItems = new StyleEnum<Align>(Align.Center);
                    ring.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                    ring.style.borderTopWidth = ring.style.borderBottomWidth = ring.style.borderLeftWidth =
                        ring.style.borderRightWidth = new StyleFloat(RxUnit(3f));
                    ring.style.borderTopColor = ring.style.borderBottomColor = ring.style.borderLeftColor =
                        ring.style.borderRightColor = new StyleColor(spot.Ring);
                    ring.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
                    ring.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                    Round(ring, side * .5f);
                    box.Add(ring);
                    A3PlayerFace(ring, spot.Player, 46f, name: spot.Name);
                    if (ring.childCount > 0) ring.ElementAt(0).style.marginRight = new StyleLength(0f);
                    var plate = new VisualElement();
                    plate.style.backgroundColor = new StyleColor(new Color(.03f, .06f, .05f, .82f));
                    plate.style.alignItems = new StyleEnum<Align>(Align.Center);
                    plate.style.maxWidth = new StyleLength(Length.Percent(lopsided ? Math.Min(98f, 18f * men.Length) : 98f));
                    Pad(plate, RxUnit(6f), 0f);
                    Round(plate, RxUnit(4f));
                    box.Add(plate);
                    string shortName = MidRecap.ShortName(spot.Name);
                    RxLabel(plate, shortName, shortName.Length > 11 ? 14f : 16f, Color.white, true, 0f).tooltip = spot.Name;
                    if (A3Layout.Known(spot.Note)) RxLabel(plate, spot.Note, 14f, spot.Ring, true, 0f);
                }
            }
            if (foot != null) RxLabel(A3MidLine(card, 26f), foot, 14f, DimColor);
        }

        private string A3MidOutput(PlayerSeason p) => A3Join(
            RecapRcx.PlayerPage.Rated(p) ? "평점 " + A3PlayerRate(p.AverageRating) : null,
            p.Goals > 0 ? p.Goals + "골" : null, p.Assists > 0 ? p.Assists + "도움" : null);

        private PlayerSeason[] A3MidSquad() => Rx.Players.Rows.Where(MidRecap.Available).ToArray();

        // ---- 1 전반기 한눈에 --------------------------------------------------------------------------

        private void A3MidHome(VisualElement host)
        {
            var race = new A3Race(Rx);
            var v = Rx.Cover;
            var d = Rx.Data;
            var r = v.Total;
            var goalLine = race.CompleteTable ? MidRecap.Nearest(d.Division, race.Table, race.Bands, A3MidGoalText()) : null;
            if (v.Position is int pos && pos > 0)
            {
                string headline = d.MediaPrediction is int media && media > 0
                    ? media == pos ? $"예상 그대로 {pos}위로 반환점" : $"예상은 {media}위, 반환점은 {pos}위"
                    : $"{pos}위로 반환점을 돌아요";
                string goal = A3MidGoalText();
                A3MidHero(1, headline, A3Join(goalLine?.Versus, A3Layout.Known(goal) ? "이사회 목표 " + goal : null));
            }
            A3Stats(host,
                ("순위", v.Position > 0 ? v.Position + "위" : null, d.MediaPrediction is int m && m > 0 && v.Position > 0 && m != v.Position
                    ? "예상보다 " + Math.Abs(m - v.Position.Value) + (m > v.Position ? "계단 위" : "계단 아래") : v.League),
                ("승점", v.Points.HasValue ? v.Points + "점" : null, A3LgRecord(r)),
                ("득실차", r != null ? A3LgDiff(r.GoalsFor - r.GoalsAgainst) : null, r != null ? r.GoalsFor + "득점 " + r.GoalsAgainst + "실점" : null),
                ("남은 리그", race.Left is int left ? left + "경기" : null, A3MidSplit(race)),
                ("경기당 승점", r?.Played > 0 && v.Points.HasValue ? RxFlowRate((double)v.Points.Value / r.Played) : null, r?.Played + "경기"));
            A3Grid(host, (1.74f, p => A3MidTarget(p, race, goalLine)), (1f, p => A3MidReport(p, race)));
            A3MidBoard(host, new (float, Action<VisualElement>[])[]
            {
                (1f, new Action<VisualElement>[] { A3MidMonths }),
                (1f, new Action<VisualElement>[] { A3MidTurns }),
                (1f, new Action<VisualElement>[] { A3MidAwards })
            }, A3Venues, p => A3OppTiers(p, race), p => A3PointsMix(p, race), A3PotmBoard);
        }

        private void A3MidReport(VisualElement host, A3Race race)
        {
            if (!race.CompleteTable) return;
            var d = Rx.Data;
            var us = race.Table.First(t => t.IsOurs);
            var rows = MidRecap.Report(d, race.Table, LiveHub.StatsFor(d.Date), LivePublished.LabResults);
            if (rows.Length == 0) return;
            var current = MidRecap.RecordCard(rows, us.Record.Played, d.Division);
            SeasonHistory.RememberCard(d, current);
            var old = MidRecap.Previous(d)?.Mid;
            if (old?.Division != d.Division || old?.Teams < 2 || old?.Played < MidRecap.MinPlayed || old?.Ranks == null) old = null;
            int? change = MidRecap.AgainstLastSeason(d, current.Played, us.Points.Value);
            var card = A3MidCard(host, "전반기 성적표", $"경기당 · {current.Teams}팀");
            foreach (var item in rows)
            {
                var place = item.Place;
                var row = A3MidRow(card, 36f);
                var ink = A3MidGrade(place.Quarter);
                var slot = RxStack(row, 1f);
                var title = A3MidLine(slot, 24f);
                RxLabel(title, place.Name, 14f, TextColor, true, 1.45f);
                RxLabel(title, place.Value, 15f, TextColor, true, .58f, true);
                RxLabel(title, place.Rank + "위", 14f, TextColor, true, .5f, true);
                A3MidPill(title, place.Grade, ink);
                var plot = RxLine(slot, 14f);
                plot.style.marginLeft = plot.style.marginRight = new StyleLength(RxUnit(7f));
                var rail = RxLine(plot, 3f);
                rail.style.flexGrow = new StyleFloat(1f);
                rail.style.backgroundColor = new StyleColor(Color.Lerp(RxSurface.TitleBg, DimColor, .5f));
                void Mark(int rank, int teams, bool former)
                {
                    var dot = new VisualElement { pickingMode = PickingMode.Ignore };
                    var s = dot.style;
                    float size = RxUnit(former ? 14f : 8f);
                    s.position = new StyleEnum<Position>(Position.Absolute);
                    s.width = s.height = new StyleLength(size);
                    s.left = new StyleLength(Length.Percent(100f * (rank - 1) / (teams - 1)));
                    s.marginLeft = new StyleLength(-size / 2);
                    s.top = new StyleLength((RxUnit(14f) - size) / 2);
                    Round(dot, size / 2);
                    if (former)
                    {
                        s.borderTopWidth = s.borderBottomWidth = s.borderLeftWidth = s.borderRightWidth = new StyleFloat(RxUnit(2f));
                        s.borderTopColor = s.borderBottomColor = s.borderLeftColor = s.borderRightColor = new StyleColor(DimColor);
                        s.backgroundColor = new StyleColor(RxSurface.TitleBg);
                    }
                    else s.backgroundColor = new StyleColor(ink);
                    plot.Add(dot);
                }
                if (old != null && old.Ranks.TryGetValue(item.Key, out int prior) && prior >= 1 && prior <= old.Teams)
                {
                    Mark(prior, old.Teams, true);
                    row.tooltip = "작년 " + old.Played + "경기째 " + prior + "위";
                }
                Mark(place.Rank, place.Teams, false);
                if (item.Key == "p" && change.HasValue)
                    RxLabel(A3MidLine(slot, 22f), "작년 이맘때 " + (us.Points - change) + "점", 14f, DimColor);
            }
            if (rows.Length < 7 && A3MidReading()) A3MidText(card, "만든 기회와 홈, 원정 기록을 읽는 중이에요.", 14f, DimColor);
            A3MidText(card, "왼쪽이 1위예요. 네 구간으로 나눠 A부터 D까지 매겨요.", 14f, DimColor);
            if (old != null) A3MidText(card, $"빈 동그라미는 작년 {old.Played}경기째 순위예요.", 14f, DimColor);
            var notes = MidRecap.Observations(current, change);
            if (notes.Length > 0)
            {
                A3MidText(card, "숫자가 말하는 것", 16f, TextColor, true);
                foreach (var note in notes) A3MidText(card, note, 14f, TextColor);
            }
        }


        private void A3MidPlaces(VisualElement host, string title, bool weakOnly)
        {
            var places = MidRecap.LeaguePlaces(Rx.Data, LiveHub.StatsFor(Rx.Data.Date));
            if (weakOnly) places = places.Where(x => x.Quarter >= 2).OrderByDescending(x => x.Rank).Take(4).ToArray();
            A3PlacesCard(host, title, places, !weakOnly);
        }

        private void A3PlacesCard(VisualElement host, string title, MidRecap.Standing[] places, bool grades)
        {
            if (places.Length == 0 || grades && places.Length < 3) return;
            if (_a3Rec != null)   // recap-draw-v2
            {
                A3RecAdd(host, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Table, Title = title, Hint = "리그 " + places[0].Teams + "팀 가운데", Left = 1,
                    Heads = grades ? new[] { "항목", "기록", "순위", "등급" } : new[] { "항목", "기록", "순위" },
                    Rel = grades ? new[] { 2.4f, 1f, .8f, .7f } : new[] { 2.4f, 1f, .8f },
                    Rows = places.Select(x => grades ? new[] { x.Name, x.Value, x.Rank + "위", x.Grade } : new[] { x.Name, x.Value, x.Rank + "위" }).ToArray(),
                    Bars = places.Select(x => 1f - (x.Rank - 1f) / Math.Max(1, x.Teams - 1)).ToArray(),
                    BarInk = places.Select(x => x.Quarter == 0 ? 0 : 1).ToArray(),
                    Foot = grades ? "A는 리그 위쪽 4분의 1, D는 아래쪽 4분의 1" : null,
                });
                return;
            }
            var card = A3MidCard(host, title, "리그 " + places[0].Teams + "팀 가운데");
            foreach (var x in places)
            {
                var row = A3MidRow(card, 34f);
                RxLabel(row, RxWidth < 960f ? x.Name.Split(" (")[0] : x.Name, 16f, TextColor, true, 1.5f);
                RxLabel(row, x.Value, 16f, TextColor, false, .8f, true);
                var slot = RxStack(row, 1.1f, 12f);
                RxBar(slot, 1f - (x.Rank - 1f) / Math.Max(1, x.Teams - 1), A3MidGrade(x.Quarter), 8f);
                RxLabel(row, x.Rank + "위", 16f, A3MidGrade(x.Quarter), true, .62f, true);
                if (grades) A3MidPill(row, x.Grade, A3MidGrade(x.Quarter));
            }
            if (grades) RxLabel(A3MidLine(card, 24f), "A는 리그 위쪽 4분의 1, D는 아래쪽 4분의 1", 14f, DimColor);
        }

        private void A3MidTarget(VisualElement host, A3Race race, MidRecap.Boundary goal)
        {
            var v = Rx.Cover;
            if (goal == null || !(v.Total?.Played > 0))
            {
                A3Ribbon(host, race, true, A3Columns <= 2 ? 150f : 230f);
                return;
            }
            var us = race.Table.First(t => t.IsOurs);
            int count = Math.Min(6, race.Table.Length);
            int first = Math.Clamp(us.Position - 1 - count / 2, 0, race.Table.Length - count);
            var near = race.Table.Skip(first).Take(count).ToArray();
            var card = A3MidCard(host, goal.Title, goal.Versus);
            var history = MidRecap.RoundTable(Rx.Data, race.Table, v.Total.Played, LivePublished.LabResults, goal.Rank);
            if (history == null && A3MidReading()) A3MidText(card, "경기별 순위를 읽는 중이에요. 다 읽으면 그래프가 저절로 나와요.", 14f, DimColor);
            bool wide = history != null && RxWidth >= 1000f;
            var pair = wide ? RxLine(card) : null;
            if (wide) pair.style.flexGrow = new StyleFloat(1f);
            var left = wide ? RxStack(pair) : card;
            if (history != null)
            {
                int farthest = history.Gaps.Max(x => Math.Abs(x));
                int worst = Array.FindIndex(history.Gaps, x => Math.Abs(x) == farthest);
                RxLabel(A3MidLine(left, 28f), $"가장 멀었던 {worst + 1}경기째  {A3LgDiff(history.Gaps[worst])}점", 15f, TextColor, true);
                A3GapPlot(left, history, worst, wide ? 146f : 112f);
                var key = A3MidLine(left, 27f);
                RxLabel(key, "0선 위는 목표 안", 14f, TextColor, false, 1f);
                foreach (var (label, ink) in new[] { ("승", A3Win), ("무", new Color(.70f, .76f, .84f)), ("패", A3Loss) })
                    A3MidPill(key, label, ink);
            }
            var right = wide ? RxStack(pair, 1.12f, 16f) : card;
            bool known = MidRecap.FullRun(Rx.Data.Division, race.Table.Length, v.Total.Played, race.Remaining, race.CompleteList);
            int meetings = 0;
            foreach (var t in near)
            {
                var row = A3MidRow(right, 31f);
                if (t.IsOurs) { row.style.backgroundColor = new StyleColor(Color.Lerp(RxSurface.TitleBg, SeasonGold, .15f)); A3Mark(row); }
                bool Same(MatchResult m) => string.Equals(t.Team, m.Opponent, StringComparison.OrdinalIgnoreCase);
                var next = race.Remaining.Where(Same).ToArray();
                meetings += next.Length;
                var past = Rx.Flow.Matches.Where(Same).ToArray();
                string note = t.IsOurs ? "우리 팀" : next.Length > 0 ?
                    string.Join(" · ", next.Select(m => (m.Date?.ToString("M월 ") ?? "") + RxFlowVenue(m))) :
                    !known || past.Length == 0 ? "일정 미정" :
                    "다 치름  " + string.Join(" ", past.Select(m => RxFlowResult(m.Outcome)));
                RxFixed(RxLabel(row, t.Position + "위", 14f, TextColor, true, 0f), 40f);
                RxLabel(row, t.Team, 15f, TextColor, t.IsOurs).tooltip = t.Team;
                RxFixed(RxLabel(row, t.Points + "점", 15f, TextColor, true, 0f, true), 49f);
                var detail = RxLabel(row, note, 14f, TextColor, false, 1.28f, true);
                detail.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
                detail.tooltip = note;
            }
            if (!Rx.Data.FixturesUnread) RxLabel(A3MidLine(right, 26f), (known ? "남은 맞대결 " : "일정이 나온 맞대결 ") + meetings + "경기", 15f, TextColor, true);
            if (race.Left is int leftCount && leftCount > 0 && known)
            {
                int added = (int)Math.Round((double)v.Total.Points / v.Total.Played * leftCount, MidpointRounding.AwayFromZero);
                var band = A3MidLine(card, 40f, 5f);
                RxLabel(band, "지금 속도라면", 14f, DimColor);
                RxLabel(band, "마지막 승점  " + (us.Points + added) + "점", 19f, TextColor, true, 1.5f, true);
                RxLabel(band, "더 모을 승점  " + added + "점", 19f, TextColor, true, 1.5f, true);
            }
        }

        private void A3GapPlot(VisualElement host, MidRecap.Timeline history, int worst, float height)
        {
            var plot = RxLine(host, height);
            plot.style.flexGrow = new StyleFloat(1f);
            var group = _rxBinding;
            int[] values = history.Gaps;
            int n = values.Length, high = Math.Max(1, values.Max()), low = Math.Min(-1, values.Min());
            float u = RxUnit(1f);
            Color zero = SeasonGold, ink = TextColor, grid = RxSurface.CardBorder, drawInk = DimColor;
            bool failed = false;
            Try(() =>
            {
                var draw = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(
                    new Action<MeshGenerationContext>(ctx =>
                    {
                        if (failed || group?.Retired == true) return;
                        try
                        {
                            float w = plot.contentRect.width, h = plot.contentRect.height - 28 * u;
                            if (w <= 0 || h <= 0) return;
                            var p = ctx.painter2D;
                            float X(int i) => (i + .5f) * w / n;
                            float Y(int value) => 7 * u + (high - value) * h / (high - low);
                            void Dot(int i, float y, Color color, float radius)
                            {
                                p.fillColor = color;
                                p.BeginPath(); p.Arc(new Vector2(X(i), y), radius * u, 0f, 360f); p.Fill();
                            }
                            foreach (int y in new[] { high, 0, low })
                            {
                                p.lineWidth = y == 0 ? 2 * u : u;
                                p.strokeColor = y == 0 ? zero : grid;
                                p.BeginPath(); p.MoveTo(new Vector2(0, Y(y))); p.LineTo(new Vector2(w, Y(y))); p.Stroke();
                            }
                            p.lineWidth = 2.5f * u; p.strokeColor = ink;
                            p.BeginPath(); p.MoveTo(new Vector2(X(0), Y(values[0])));
                            for (int i = 1; i < n; i++) p.LineTo(new Vector2(X(i), Y(values[i])));
                            p.Stroke();
                            Dot(worst, Y(values[worst]), values[worst] < 0 ? A3Loss : A3Win, 5);
                            Dot(n - 1, Y(values[^1]), zero, 5);
                            for (int i = 0; i < n; i++)
                                Dot(i, h + 21 * u, history.Results[i] == 'W' ? A3Win : history.Results[i] == 'D' ? drawInk : A3Loss, 3.5f);
                        }
                        catch (Exception) { failed = true; }
                    }));
                plot.generateVisualContent = draw;
                group?.Paints.Add(plot);
                RxKeep(draw);
            });
        }


        private void A3MidTurns(VisualElement host)
        {
            var turns = MidRecap.Turns(Rx.Flow);
            if (turns.Length == 0) return;
            var card = A3MidCard(host, "전반기를 바꾼 " + (turns.Length == 1 ? "경기" : turns.Length == 2 ? "두 경기" : "세 경기"));
            foreach (var t in turns)
            {
                var g = t.Match;
                var row = A3MidRow(card, 62f);
                A3Badge(row, g.Opponent, 40f);
                var text = RxStack(row, 1f, 10f);
                RxLabel(A3MidLine(text, 20f), A3Join(g.Opponent, g.Date?.ToString("M월 d일") + " " + RxFlowVenue(g)), 14f, DimColor);
                var score = A3MidLine(text, 32f);
                var ink = g.Outcome == 'W' ? A3Win : g.Outcome == 'L' ? A3Loss : TextColor;
                RxLabel(score, RxFlowScore(g) + " " + RxFlowResult(g.Outcome), 24f, ink, true, 0f);
                RxLabel(score, t.Note, 14f, TextColor, false, 1f, true);
            }
        }

        private void A3MidMonths(VisualElement host)
        {
            var months = Rx.Flow.Months;
            if (months.Length < 2) return;
            var card = A3MidCard(host, "달마다 모은 승점", "리그");
            var band = RxLine(card, 0f, 6f);
            band.style.height = new StyleLength(StyleKeyword.Auto);
            band.style.minHeight = new StyleLength(RxUnit(190f));
            band.style.maxHeight = new StyleLength(RxUnit(380f));
            band.style.flexGrow = new StyleFloat(1f);
            band.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            int top = Math.Max(1, months.Max(m => m.Points));
            foreach (var m in months)
            {
                var box = RxStack(band, 1f, band.childCount > 0 ? 8f : 0f);
                box.style.alignItems = new StyleEnum<Align>(Align.Center);
                // The room above a bar and the bar share the height, so the bars grow with the box.
                var above = new VisualElement { pickingMode = PickingMode.Ignore };
                above.style.flexGrow = new StyleFloat(1f - (float)m.Points / top);
                box.Add(above);
                RxLabel(box, m.Points + "점", 18f, TextColor, true, 0f);
                var bar = new VisualElement { pickingMode = PickingMode.Ignore };
                bar.style.alignSelf = new StyleEnum<Align>(Align.Stretch);
                bar.style.minHeight = new StyleLength(RxUnit(6f));
                bar.style.flexGrow = new StyleFloat(Math.Max(.02f, (float)m.Points / top));
                bar.style.backgroundColor = new StyleColor(m.Points == top ? SeasonGold : Color.Lerp(RxSurface.TitleBg, SeasonGold, .55f));
                box.Add(bar);
                RxLabel(box, m.Month + "월", 16f, TextColor, true, 0f);
                RxLabel(box, $"{m.Won}승 {m.Drawn}무 {m.Lost}패", 14f, DimColor, false, 0f);
                RxLabel(box, "경기당 " + RxFlowRate(m.Ppg), 14f, DimColor, false, 0f);
            }
        }

        private void A3MidAwards(VisualElement host)
        {
            var squad = A3MidSquad();
            if (squad.Length < 5) return;
            var given = new List<(string Title, PlayerSeason Player, string Note)>();
            void Give(string title, PlayerSeason p, string note)
            {
                if (p == null) return;
                int had = given.FindIndex(x => x.Player == p); // one row for each man, with both of his titles
                if (had < 0) given.Add((title, p, note));
                else given[had] = (given[had].Title + " · " + title, p, given[had].Note);
            }
            var mvp = Rx.Players.Mvp;
            Give("전반기 MVP", mvp, mvp == null ? null : A3MidOutput(mvp));
            var scorer = squad.Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).ThenBy(p => p.Minutes).FirstOrDefault();
            int goals = squad.Sum(p => p.Goals);
            Give("최다 득점", scorer, scorer == null ? null : scorer.Goals + "골 · 팀 골의 " + (100.0 * scorer.Goals / goals).ToString("0") + "%");
            var arrival = MidRecap.Signings(Rx.Data).Where(s => s.Verdict == 0).OrderByDescending(s => s.Player.AverageRating).FirstOrDefault();
            Give("최고의 영입", arrival?.Player, arrival == null ? null : A3Join(arrival.Player.Appearances + "경기", A3MidOutput(arrival.Player)));
            int bar = Math.Max(5, squad.Max(p => p.Appearances) * 2 / 5);
            var wall = squad.Where(p => p.PositionLine is 0 or 1 && p.Appearances >= bar && RecapRcx.PlayerPage.Rated(p))
                .OrderByDescending(p => p.AverageRating).FirstOrDefault();
            Give("뒷문 지킴이", wall, wall == null ? null : A3Join(wall.Appearances + "경기", "평점 " + A3PlayerRate(wall.AverageRating)));
            var young = squad.Where(p => p.Age is > 0 and <= 21 && p.Appearances >= 5 && RecapRcx.PlayerPage.Rated(p))
                .OrderByDescending(p => p.AverageRating).FirstOrDefault();
            Give("빛난 어린 선수", young, young == null ? null : A3Join(young.Age + "세", A3MidOutput(young)));
            if (given.Count < 2) return;
            var card = A3MidCard(host, "전반기 상", A3Join("모든 대회", mvp != null ? (Rx.Players.Minimum > 1 ? "MVP는 " + Rx.Players.Minimum + "경기부터" : null) : null));
            foreach (var (title, player, note) in given)
                RxLabel(A3MidMan(card, player, player.Name, note), title, title.Length > 12 ? 14f : 16f, SeasonGold, true, title.Length > 12 ? 1.5f : .9f, true);
        }

        // ---- 2 전반기 선수 ----------------------------------------------------------------------------

        private void A3MidPlayers(VisualElement host)
        {
            var squad = A3MidSquad();
            var scorer = squad.Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).ThenBy(p => p.Minutes).FirstOrDefault();
            var helper = squad.Where(p => p.Assists > 0).OrderByDescending(p => p.Assists).ThenBy(p => p.Minutes).FirstOrDefault();
            var mvp = Rx.Players.Mvp;
            var arrivals = MidRecap.Signings(Rx.Data);
            var face = mvp ?? scorer ?? helper;
            if (face != null)
            {
                string headline = scorer != null && helper != null && scorer != helper
                    ? $"{MidRecap.ShortName(scorer.Name)} {scorer.Goals}골, {MidRecap.ShortName(helper.Name)} {helper.Assists}도움"
                    : $"{MidRecap.ShortName(face.Name)}의 전반기, {A3MidOutput(face)}";
                A3MidHero(2, headline, A3Join(mvp != null ? "전반기 MVP " + mvp.Name + A3MidMvpRule() : null, "뛴 선수 " + squad.Length + "명"), face);
            }
            int freshGoals = arrivals.Sum(a => a.Player.Goals);
            A3Stats(host,
                ("전반기 MVP", mvp != null && RecapRcx.PlayerPage.Rated(mvp) ? A3PlayerRate(mvp.AverageRating) : null, mvp?.Name),
                ("최다 득점", scorer != null ? scorer.Goals + "골" : null, scorer?.Name),
                ("최다 도움", helper != null ? helper.Assists + "개" : null, helper?.Name),
                ("새 얼굴 골", arrivals.Length > 0 ? freshGoals + "골" : null, "영입 " + arrivals.Length + "명"),
                ("뛴 선수", squad.Length > 0 ? squad.Length + "명" : null, "10경기 이상 " + squad.Count(p => p.Appearances >= 10) + "명"),
                ("평균 나이", squad.Sum(p => p.Age > 0 ? p.Minutes : 0) > 0 ? (squad.Where(p => p.Age > 0).Sum(p => (double)p.Age * p.Minutes) /
                    squad.Where(p => p.Age > 0).Sum(p => p.Minutes)).ToString("0.0", CultureInfo.InvariantCulture) + "세" : null, "뛴 시간으로 계산"));
            A3MidBoard(host, new (float, Action<VisualElement>[])[]
            {
                (1.08f, new Action<VisualElement>[] { p => A3MidEleven(p, squad) }),
                (1f, new Action<VisualElement>[] { p => A3MidArrivals(p, arrivals), p => A3MidGoals(p, squad) }),
                (1f, new Action<VisualElement>[] { A3MidForm, A3MidUnused })
            }, A3SquadLines, p => A3AgeBands(p, squad), A3PotmBoard);
        }

        // The season's award asks for two thirds of the games, so a man with fewer games can stand above the MVP on rating.
        private string A3MidMvpRule() =>
            Rx.Players.Minimum > 1 ? " (" + Rx.Players.Minimum + "경기 이상 가운데 평점 1위)" : "";

        private void A3MidEleven(VisualElement host, PlayerSeason[] squad)
        {
            var pitches = Rx.Doc.Sections.Where(s => s.Id == "lineup").SelectMany(s => s.Blocks).OfType<Pitch>().Where(t => t.Lines.Count > 0).ToArray();
            var pitch = pitches.FirstOrDefault(t => (t.Caption ?? "").Contains("베스트") ||
                (t.Caption ?? "").IndexOf("best", StringComparison.OrdinalIgnoreCase) >= 0) ?? pitches.FirstOrDefault();
            if (pitch == null) return;
            var players = squad.GroupBy(p => p.Name, StringComparer.Ordinal).Where(g => g.Count() == 1).ToDictionary(g => g.Key, g => g.First(), StringComparer.Ordinal);
            var lines = pitch.Lines.Where(l => l != null).Select(line => line.Where(s => s != null && A3UsableName(s.Name)).Select(s =>
            {
                players.TryGetValue(s.Name, out var p);
                bool rated = p != null && RecapRcx.PlayerPage.Rated(p);
                var ink = !rated ? DimColor : p.AverageRating >= 7.2 ? A3Gold : p.AverageRating >= 6.8 ? A3Win : p.AverageRating >= 6.6 ? TextColor : A3Loss;
                return new A3MidSpot(p, s.Name, rated ? A3PlayerRate(p.AverageRating) : s.Rating, ink, s.X);
            }).ToArray()).Where(l => l.Length > 0).ToArray();
            var mvp = Rx.Players.Mvp;
            var above = mvp == null ? null : lines.SelectMany(l => l).Select(s => s.Player).Where(p => p != null && RecapRcx.PlayerPage.Rated(p) &&
                p.AverageRating > mvp.AverageRating && p.Appearances < Rx.Players.Minimum).OrderByDescending(p => p.AverageRating).FirstOrDefault();
            A3MidPitch(host, "전반기 베스트 11", "숫자는 평점", lines, above == null ? null :
                $"MVP는 {Rx.Players.Minimum}경기 이상 뛴 선수만 봐요. {MidRecap.ShortName(above.Name)} {above.Appearances}경기");
        }

        private void A3MidArrivals(VisualElement host, MidRecap.Signing[] arrivals)
        {
            if (arrivals.Length == 0) return;
            var card = A3MidCard(host, "영입 선수, 반년 뒤", arrivals.Length + "명");
            // Everyone up to ten; a longer list folds, those who hardly play included.
            foreach (var a in arrivals.Take(arrivals.Length <= 10 || _a3MidAllIn ? arrivals.Length : 8))
            {
                var p = a.Player;
                string fee = a.Deal.Loan ? "임대" : a.Deal.Fee > 0 ? A3Money(a.Deal.Fee) : null;
                var row = A3MidMan(card, p, p.Name, A3Join(fee, p.Appearances + "경기", p.Goals > 0 ? p.Goals + "골" : null, p.Assists > 0 ? p.Assists + "도움" : null));
                if (RecapRcx.PlayerPage.Rated(p)) RxLabel(row, A3PlayerRate(p.AverageRating), 16f, TextColor, true, 0f, true);
                A3MidPill(row, a.Verdict == 0 ? "자리 잡음" : a.Verdict == 1 ? "기다리는 중" : "거의 못 뜀", a.Verdict == 0 ? A3Win : a.Verdict == 1 ? A3Gold : A3Loss);
            }
            if (arrivals.Length > 10)
                RxButton(RxLine(card, RxRow, 4f), _a3MidAllIn ? "접기" : "나머지 " + (arrivals.Length - 8) + "명 보기", () => { _a3MidAllIn = !_a3MidAllIn; RxRefresh(); }, false, 1f);
            RxLabel(A3MidLine(card, 24f), "자리 잡음 = 경기의 40% 이상 나오고 평점 6.8 이상", 14f, DimColor);
        }

        private void A3MidGoals(VisualElement host, PlayerSeason[] squad)
        {
            var men = squad.Where(p => p.Goals + p.Assists > 0).OrderByDescending(p => p.Goals + p.Assists).ThenByDescending(p => p.Goals).Take(6).ToArray();
            if (men.Length < 2) return;
            var card = A3MidCard(host, "골과 도움", "모든 대회 · 금색 골, 파랑 도움");
            float top = men[0].Goals + men[0].Assists;
            foreach (var p in men)
            {
                var row = A3MidRow(card, 38f);
                A3PlayerFace(row, p, 30f);
                RxLabel(row, p.Name, 16f, TextColor, true, 1.4f).tooltip = p.Name;
                var bar = RxLine(RxStack(row, 1.2f, 6f), 12f);
                void Part(int n, Color ink)
                {
                    if (n <= 0) return;
                    var part = new VisualElement { pickingMode = PickingMode.Ignore };
                    part.style.width = new StyleLength(Length.Percent(100f * n / top));
                    part.style.height = new StyleLength(RxUnit(12f));
                    part.style.backgroundColor = new StyleColor(ink);
                    bar.Add(part);
                }
                Part(p.Goals, SeasonGold);
                Part(p.Assists, new Color(.50f, .70f, 1f));
                RxLabel(row, p.Goals + "골 " + p.Assists + "도움", 16f, TextColor, true, 1f, true);
            }
        }

        private void A3MidForm(VisualElement host) =>
            A3FormCard(host, "오르는 선수, 내려가는 선수", MidRecap.Form(Rx.Data));

        private void A3FormCard(VisualElement host, string title, (MidRecap.Change[] Rows, string Label) form)
        {
            var (rows, label) = form;
            if (rows.Length < 2) return;
            var up = rows.Where(r => r.Delta > 0).Take(3);
            var down = rows.Where(r => r.Delta < 0).Reverse().Take(3).Reverse();
            var card = A3MidCard(host, title, label);
            foreach (var r in up.Concat(down))
            {
                var row = A3MidRow(card, 42f);
                A3PlayerFace(row, r.Player, 34f);
                RxLabel(row, r.Player.Name, 16f, TextColor, true, 1.6f).tooltip = r.Player.Name;
                RxLabel(row, A3PlayerRate(r.Before), 14f, DimColor, false, .55f, true);
                var ink = r.Delta > 0 ? A3Win : A3Loss;
                RxBar(RxStack(row, .8f, 8f), (float)Math.Abs(r.Delta) / .6f, ink, 9f);
                RxLabel(row, A3PlayerRate(r.Now), 16f, TextColor, true, .6f, true);
                RxLabel(row, (r.Delta > 0 ? "▲ " : "▼ ") + MidRecap.Rate(Math.Abs(r.Delta)), 16f, ink, true, .85f, true);
            }
        }

        private void A3MidUnused(VisualElement host)
        {
            var men = MidRecap.Unused(Rx.Data);
            if (men.Length == 0) return;
            var card = A3MidCard(host, "거의 못 뛴 선수", "200분 미만" + (men.Length > 6 ? " · 6명 / " + men.Length + "명" : ""));
            foreach (var p in men.Take(6))
            {
                var row = A3MidMan(card, p, p.Name, A3Join(p.Age > 0 ? p.Age + "세" : null, MidRecap.PlacesOf(p.BestPosition, p.Positions).Select(MidRecap.SpotName).FirstOrDefault()));
                RxLabel(row, p.Minutes + "분", 16f, TextColor, true, .5f, true);
                RxLabel(row, A3Wage(p) is string wage ? "주급 " + wage : "", 14f, DimColor, false, 1f, true);
            }
            RxButton(RxLine(card, RxRow, 4f), "이적시장 준비에서 정리하기  ›", () => RxOpen(3), false, 1f);
        }

        // ---- 3 후반기 전망 -------------------------------------------------------------------------

        private void A3MidAhead(VisualElement host)
        {
            var race = new A3Race(Rx);
            var v = Rx.Cover;
            var d = Rx.Data;
            var months = race.Remaining.Where(m => m.Date.HasValue).GroupBy(m => (m.Date.Value.Year, m.Date.Value.Month))
                .Select(g => (g.Key.Month, Games: g.ToArray(), Ranks: g.Where(m => race.Opponents.ContainsKey(m.Opponent))
                    .Select(m => race.Opponents[m.Opponent].Position).ToArray()))
                .Where(g => g.Games.Length >= 3 && g.Ranks.Length == g.Games.Length).ToArray();
            int above = v.Position is int pos ? race.Remaining.Count(m => race.Opponents.TryGetValue(m.Opponent, out var t) && t.Position < pos) : 0;
            string headline = null;
            if (race.CompleteTable && months.Length >= 2)
            {
                var hard = months.OrderBy(g => g.Ranks.Average()).First();
                int strong = hard.Ranks.Count(x => A3Story.Tier(x, race.Table.Length) == 0);
                headline = strong >= 2 ? $"{hard.Month}월이 고비, 상위권 {strong}팀을 만나요" : $"{hard.Month}월 상대가 가장 강해요";
            }
            bool allKnown = MidRecap.FullRun(d.Division, race.Table.Length, v.Total?.Played ?? 0, race.Remaining, race.CompleteList);
            headline ??= !allKnown ? $"일정이 나온 {race.Remaining.Length}경기만 살펴봐요" : race.Left is int rest ? $"리그 {rest}경기가 남았어요" : null;
            var again = MidRecap.Rematches(Rx.Flow.Matches, race.Remaining);
            var busy = MidRecap.Busiest(d.Unavailable.Contains("matches") ? Array.Empty<MatchResult>() : d.Upcoming.Where(m => m != null && !m.Friendly));
            if (headline != null) A3MidHero(3, headline, A3Join(allKnown && race.Left is int l ? "남은 리그 " + l + "경기" : null, A3MidSplit(race)));
            string keep = null, keepHint = null;
            if (allKnown && race.CompleteTable && race.Left > 0 && v.Position is int place && v.Points is int points)
            {
                double chase = race.Table.Where(t => t.Position > place && t.Points.HasValue && t.Record?.Played > 0)
                    .Select(t => t.Points.Value + (double)t.Points.Value / t.Record.Played * (v.Total.Played + race.Left.Value - t.Record.Played))
                    .DefaultIfEmpty(0).Max();
                int needed = (int)Math.Floor(chase) + 1 - points;
                if (needed > 0 && needed <= 3 * race.Left) { keep = needed + "점"; keepHint = "경기당 " + RxFlowRate((double)needed / race.Left.Value); }
            }
            A3Stats(host,
                (allKnown ? "남은 경기" : "나온 일정", race.Remaining.Length.ToString(), A3MidSplit(race)),
                ("위 팀과", v.Position > 1 && race.CompleteTable && race.CompleteList ? above + "경기" : null, "지금 순위 기준"),
                (v.Position + "위 지키려면", keep, keepHint),
                ("가장 바쁜 14일", busy.Count >= 3 ? busy.Count + "경기" : null, busy.From.ToString("M월 d일") + "부터"),
                ("갚아 줄 팀", again.Length > 0 ? again.Length + "팀" : null, "리그 패배"),
                ("상대 평균", race.Average, "현재 순위"));
            A3MidRunIn(host, race);
            A3MidBoard(host, new (float, Action<VisualElement>[])[]
            {
                (1f, new Action<VisualElement>[] { p => A3MidAgain(p, race, again) }),
                (1.1f, new Action<VisualElement>[] { A3MidComings })
            }, A3CupDates, p => A3MonthsAhead(p, race), p => { if (allKnown) A3Safety(p, race); });
        }

        // Only fixture identities and choices survive chapter changes. Bindings stay on the chapter.
        private string _midRunKey;
        private readonly Dictionary<(string Opponent, bool Home, DateTime? Day, int Leg), int> _midRunPicks = new();

        private void A3MidRunIn(VisualElement host, A3Race race)
        {
            var games = race.Remaining;
            var v = Rx.Cover;
            if (games.Length == 0 || v.Total?.Played is not > 0 || v.Points is not int points) return;
            var d = Rx.Data;
            int played = v.Total.Played, teams = race.Table.Length;
            string key = string.Join("|", d.SaveName ?? d.Career, d.CareerStart, d.Season, d.Club, d.ClubArtworkId, played);
            if (_midRunKey != key) { _midRunKey = key; _midRunPicks.Clear(); }
            var ids = games.Select((m, i) => (m.Opponent, m.Home, m.Date, games.Take(i).Count(g =>
                g.Opponent == m.Opponent && g.Home == m.Home && g.Date == m.Date))).ToArray();
            var ranks = games.Select(m => race.CompleteTable && race.Opponents.TryGetValue(m.Opponent, out var t) ? t.Position : 0).ToArray();
            bool full = race.CompleteTable && MidRecap.FullRun(d.Division, teams, played, games, race.CompleteList) && ranks.All(p => p > 0);
            var goal = full ? MidRecap.Nearest(d.Division, race.Table, race.Bands, A3MidGoalText()) : null;
            int[] Preset(int mode) => MidRecap.Choices(mode, games, Rx.Flow.Matches, v.Position ?? 0, ranks);
            var picks = Preset(0);
            for (int i = 0; i < games.Length; i++)
                if (_midRunPicks.TryGetValue(ids[i], out int pick)) picks[i] = pick;

            var card = RxCard(host, "남은 경기 눌러 보기", RxGap,
                full ? "비움 · 승 · 무 · 패 순으로 바뀌어요" : $"일정이 나온 {games.Length}경기만 셈해요");
            var top = A3MidLine(card, 50f);
            var score = RxLabel(top, "", 29f, TextColor, true, 1.3f);
            var picked = RxLabel(top, "", 15f, TextColor, true, 1.45f, true);
            var scale = A3MidLine(card, 30f);
            var progress = RxStack(scale, 1f);
            var rail = RxLine(progress, 7f);
            rail.style.backgroundColor = new StyleColor(RxSurface.CardBorder);
            var fill = new VisualElement();
            fill.style.height = new StyleLength(RxUnit(7f));
            fill.style.backgroundColor = new StyleColor(A3Win);
            rail.Add(fill);
            var tick = new VisualElement();
            tick.style.position = new StyleEnum<Position>(Position.Absolute);
            tick.style.height = new StyleLength(RxUnit(19f));
            tick.style.width = new StyleLength(RxUnit(3f));
            tick.style.top = new StyleLength(RxUnit(-6f));
            tick.style.backgroundColor = new StyleColor(SeasonGold);
            rail.Add(tick);
            var line = RxLabel(scale, "", 15f, TextColor, true, 1.1f, true);
            var cells = new VisualElement[games.Length];
            var states = new Label[games.Length];
            string[] words = { "비움", "승", "무", "패" };
            void Cell(int i)
            {
                int value = picks[i];
                _midRunPicks[ids[i]] = value;
                states[i].text = words[value];
                var ink = value == 1 ? A3Win : value == 2 ? DimColor : A3Loss;
                cells[i].style.backgroundColor = new StyleColor(value == 0 ? RxSurface.TileBg : Color.Lerp(RxSurface.TitleBg, ink, .24f));
            }
            void UpdateTotals()
            {
                var result = MidRecap.Project(points, played, picks, ranks, race.Table, full, goal?.Rank ?? 0);
                score.text = (full ? "마지막 " : "여기까지 ") + result.Points + "점" + (result.Rank is int r ? "  ·  " + r + "위" : "");
                picked.text = $"{games.Length}경기 가운데 {result.Picked}경기를 골랐어요";
                float At(int p) => Math.Clamp(100f * (p - points) / (3 * games.Length), 0f, 100f);
                fill.style.width = new StyleLength(Length.Percent(At(result.Points)));
                tick.style.display = new StyleEnum<DisplayStyle>(result.Line.HasValue ? DisplayStyle.Flex : DisplayStyle.None);
                if (result.Line is int mark)
                {
                    tick.style.left = new StyleLength(Length.Percent(At(mark)));
                    int over = result.Points - mark;
                    line.text = $"{goal.Rank}위 선 {mark}점" + (over == 0 ? "과 같아요" : over > 0 ? $"보다 {over}점 많아요" : $"까지 {-over}점 모자라요");
                }
                else line.text = "지금보다 " + A3LgDiff(result.Points - points) + "점";
            }
            var presets = new[] { "전반기 결과 그대로", "홈은 다 이기면", "아래 팀만 다 이기면", "모두 비우기" };
            var buttons = A3MidLine(card, 36f);
            for (int k = 0; k < presets.Length; k++)
            {
                if (k == 2 && RxWidth < 750f) buttons = A3MidLine(card, 36f);
                if (k == 2 && (!race.CompleteTable || v.Position is not > 0)) continue;
                int mode = k;
                RxButton(buttons, presets[k], () =>
                {
                    picks = Preset(mode);
                    for (int i = 0; i < picks.Length; i++) Cell(i);
                    UpdateTotals();
                }, false, 1f);
            }

            int across = Math.Clamp((int)(RxWidth / 153f), 2, 14);
            int used = 0;
            VisualElement strip = null;
            foreach (var month in Enumerable.Range(0, games.Length).GroupBy(i => games[i].Date?.ToString("yyyy-MM")))
            {
                var indices = month.ToArray();
                for (int start = 0; start < indices.Length; start += across)
                {
                    int span = Math.Min(across, indices.Length - start);
                    if (strip == null || used + span > across)
                    {
                        if (used > 0 && used * 2 < across) RxStack(strip, across - used);
                        strip = RxLine(card, 0f, 5f);
                        used = 0;
                    }
                    var block = RxStack(strip, span, used > 0 ? 10f : 0f);
                    used += span;
                    RxLabel(A3MidLine(block, 25f), games[indices[start]].Date?.ToString("M월") ?? "날짜 미정", 15f, TextColor, true);
                    var row = RxLine(block);
                    for (int j = start; j < start + span; j++)
                    {
                        int i = indices[j];
                        var m = games[i];
                        int tier = ranks[i] == 0 ? -1 : A3Story.Tier(ranks[i], teams);
                        var box = cells[i] = RxStack(row, 1f, j == start ? 0f : 5f);
                        box.style.borderTopColor = new StyleColor(tier < 0 ? DimColor : tier == 0 ? A3Loss : tier == 1 ? A3Gold : A3Win);
                        box.style.borderTopWidth = new StyleFloat(RxUnit(4f));
                        Round(box, RxUnit(4f));
                        var hit = new VisualElement();
                        box.Add(hit);
                        Pad(hit, RxUnit(6f), RxUnit(3f));
                        var head = A3MidLine(hit, 24f);
                        RxLabel(head, (m.Date?.ToString("d일 ") ?? "") + RxFlowVenue(m), 14f, TextColor);
                        states[i] = RxLabel(head, "", 16f, TextColor, true, 0f, true);
                        var name = RxLabel(A3MidLine(hit, 25f), (ranks[i] > 0 ? ranks[i] + "위 " : "") + m.Opponent, 14f, TextColor, true);
                        name.tooltip = m.Opponent;
                        Cell(i);
                        RxAction(hit, () => { picks[i] = (picks[i] + 1) % 4; Cell(i); UpdateTotals(); });
                    }
                }
            }
            if (used * 2 < across) RxStack(strip, across - used);
            UpdateTotals();
            if (race.CompleteTable)
                A3MidText(card, A3Join("위쪽 띠는 상대 순위", "빨강 " + A3Story.TierName(0, teams),
                    "노랑 " + A3Story.TierName(1, teams), "초록 " + A3Story.TierName(2, teams)), 14f, DimColor);
            A3MidText(card, "예측이 아니라 계산이에요. 고른 맞대결은 양쪽에 반영하고 나머지는 각 팀의 지금 경기당 승점으로 셈해요.", 14f, TextColor);
        }


        private void A3MidAgain(VisualElement host, A3Race race, MidRecap.Again[] again)
        {
            if (again.Length == 0) return;
            var card = A3MidCard(host, "다시 만나는 팀", "전반기에 진 상대");
            foreach (var x in again.Take(8))
            {
                var row = A3MidRow(card, 34f);
                A3Badge(row, x.Next.Opponent);
                RxLabel(row, "  " + x.Next.Opponent, 16f, TextColor, true, 1.7f).tooltip = x.Next.Opponent;
                RxLabel(row, race.Opponents.TryGetValue(x.Next.Opponent, out var t) ? t.Position + "위" : "", 14f, DimColor, false, .5f, true);
                RxLabel(row, RxFlowScore(x.Lost), 16f, A3Loss, true, .6f, true);
                RxLabel(row, A3Join(x.Next.Date?.ToString("M월 d일")) + " " + RxFlowVenue(x.Next), 14f, TextColor, false, 1.1f, true);
            }
        }

        private void A3MidComings(VisualElement host)
        {
            var d = Rx.Data;
            if (d.Unavailable.Contains("players")) return;
            var back = d.Players.Where(MidRecap.Available).Select(p => (Player: p, Days: MidRecap.InjuryDays(d, p))).Where(x => x.Days >= 7)
                .OrderBy(x => x.Days).Take(3).ToArray();
            var leaving = MidRecap.Expiring(d).Take(4).ToArray();
            var loans = d.Players.Where(p => MidRecap.Available(p) && p.LoanIn == true && p.Appearances > 0).OrderByDescending(p => p.Minutes).Take(2).ToArray();
            if (back.Length + leaving.Length + loans.Length == 0) return;
            var card = A3MidCard(host, "돌아올 선수, 떠날 수 있는 선수");
            foreach (var (p, days) in back)
                A3MidPill(A3MidMan(card, p, p.Name, A3Join(p.InjuryText, d.Date is DateTime day ? day.AddDays(days).ToString("M월 d일") + "쯤 복귀" : MidRecap.Length(days))), "복귀", A3Win);
            foreach (var p in leaving)
                A3MidPill(A3MidMan(card, p, p.Name, A3Join("계약 " + p.ContractEnd?.ToString("yyyy.MM.dd"), p.Minutes > 0 ? p.Minutes.ToString("N0") + "분" : null)),
                    MidRecap.MonthsLeft(d, p) is int m && m > 0 ? "계약 " + m + "개월" : "곧 만료", A3Loss);
            foreach (var p in loans)
                A3MidPill(A3MidMan(card, p, p.Name, A3Join(A3Layout.Known(p.LoanFrom) ? p.LoanFrom + "에서 임대" : "임대", p.Appearances + "경기")), "임대", A3Gold);
        }

        // ---- 4 이적시장 준비 ---------------------------------------------------------------------------

        private void A3MidMarket(VisualElement host)
        {
            var d = Rx.Data;
            var squad = MidRecap.Squad(d);
            var weak = squad.Where(x => x.Level < 2).OrderBy(x => x.Level).ThenBy(x => x.Score).ToArray();
            var urgent = weak.Where(x => x.Level == 0).ToArray();
            int? days = MidRecap.DaysToWindow(d);
            string when = days is not int n ? null : n > 0 ? n + "일 남았어요" : n == 0 ? "오늘 열려요" : "이적시장이 열려 있어요";
            string headline = squad.Length == 0 ? "이적시장 전에 볼 것들" :
                urgent.Length >= 2 ? $"{urgent[0].Name}, {urgent[1].Name}부터 보강해요" :
                urgent.Length == 1 ? $"{urgent[0].Name} 자리가 가장 급해요" :
                weak.Length > 0 ? $"급한 자리는 없어요. {weak[0].Name}만 지켜봐요" : "모든 자리가 든든해요";
            A3MidHero(4, headline, A3Join(days != null ? "겨울 이적시장 " + (days > 0 ? MidRecap.WindowOpen(d.Season)?.ToString("M월 d일") + " 시작" : "진행 중") : null, days > 0 ? when : null));
            bool money = !d.Unavailable.Contains("finances");
            var ending = MidRecap.Expiring(d);
            A3Stats(host,
                ("이적시장까지", days is int left && left >= 0 ? left == 0 ? "오늘" : left + "일" : null, "1월 1일 기준"),
                ("보강 먼저", squad.Length > 0 ? urgent.Length + "곳" : null, urgent.Length > 0 ? string.Join(", ", urgent.Take(2).Select(x => x.Name)) : "급한 자리 없음"),
                ("이적 예산", money && d.TransferBudget is double budget && budget >= 0 ? A3Money(budget) : null, "남은 돈"),
                ("주급 여유", money && d.WageBudgetRemaining is double room ? A3Money(room) : null, "한 주"),
                ("계약 6개월 이내", d.Unavailable.Contains("players") || !d.Players.Any(p => p?.ContractEnd != null) ? null : ending.Length + "명", string.Join(", ", ending.Take(2).Select(p => MidRecap.ShortName(p.Name)))));
            A3MidBoard(host, new (float, Action<VisualElement>[])[]
            {
                (1.05f, new Action<VisualElement>[] { p => A3MidDepth(p, squad) }),
                (1.05f, new Action<VisualElement>[] { p => A3MidWeak(p, weak), p => A3MidPlaces(p, "팀의 약점", true), p => A3MidSolid(p, squad) }),
                (1f, new Action<VisualElement>[] { p => A3MidCandidates(p, weak), p => A3MidRoom(p, money) })
            }, A3ContractYears, p => A3AgeBands(p, A3MidSquad()), p => A3Budgets(p, money));
        }

        private void A3MidDepth(VisualElement host, MidRecap.Depth[] squad)
        {
            var lineup = Rx.Data.MatchLineup?.Players;
            if (squad.Length == 0 || lineup == null) return;
            var men = Rx.Data.Players.Where(p => p != null).ToArray();
            var lines = lineup.Where(p => p.Line is >= 0 and <= 5).GroupBy(p => p.Line.Value).OrderByDescending(g => g.Key)
                .Select(g => g.OrderBy(p => p.IndexAcrossPitch).Select((x, i) => (Man: x, At: g.Select(p => p.IndexAcrossPitch).Distinct().Count() == g.Count() ? 50f + x.IndexAcrossPitch * 19f : 100f * (i + .5f) / g.Count())).Select(t =>
                {
                    var x = t.Man;
                    var spot = squad.FirstOrDefault(s => s.Spot == MidRecap.PlaceOfCode(x.Position));
                    var player = men.FirstOrDefault(p => x.PersonId.HasValue && p.PersonId.HasValue ? x.PersonId == p.PersonId : x.Name == p.Name);
                    string note = spot == null ? null : spot.Backup.Length == 0 ? "백업 없음" :
                        "백업 " + (RecapRcx.PlayerPage.Rated(spot.Backup[0]) ? A3PlayerRate(spot.Backup[0].AverageRating) : spot.Backup.Length + "명");
                    return new A3MidSpot(player, x.Name, note, spot == null ? DimColor : A3MidLevel(spot.Level), t.At);
                }).ToArray()).ToArray();
            A3MidPitch(host, "자리별 상태", "가장 많이 쓴 선발", lines, "빨강 보강 먼저  ·  노랑 지켜보기  ·  초록 괜찮음");
        }

        private void A3MidWeak(VisualElement host, MidRecap.Depth[] weak)
        {
            if (weak.Length == 0) return;
            var card = A3MidCard(host, "약한 자리와 이유", "100점 만점, 주전·백업·나이");
            int at = 0;
            foreach (var x in weak.Take(RxHeight >= 860f ? 4 : 3))
            {
                var row = A3MidRow(card, 66f);
                row.style.maxHeight = new StyleLength(StyleKeyword.None);
                if (x.First.Length > 0) A3PlayerFace(row, x.First[0], 50f);
                var text = RxStack(row, 1f, 8f);
                var head = A3MidLine(text, 28f);
                RxLabel(head, x.Name, 18f, TextColor, true, 0f);
                A3MidPill(head, x.Level == 0 ? ++at + "순위" : "지켜보기", A3MidLevel(x.Level));
                RxLabel(head, x.Score + "점", 16f, A3MidLevel(x.Level), true, 1f, true);
                A3MidText(text, x.Why.Count > 0 ? string.Join("  ·  ", x.Why.Take(3)) : "주전과 백업의 평점이 낮은 편이에요", 14f, TextColor);
            }
        }

        // The places that need nothing now: shown short, so a place left out above is not a question.
        private void A3MidSolid(VisualElement host, MidRecap.Depth[] squad)
        {
            var rows = squad.Where(x => x.Level == 2).OrderBy(x => x.Score).ToArray();
            if (rows.Length == 0) return;
            var card = A3MidCard(host, "괜찮은 자리", "주전 / 백업 평점");
            foreach (var x in rows)
            {
                var row = A3MidRow(card, 30f);
                RxLabel(row, x.Name, 16f, TextColor, true, 1.2f);
                string back = x.Backup.Length > 0 && RecapRcx.PlayerPage.Rated(x.Backup[0]) ? A3PlayerRate(x.Backup[0].AverageRating) : "기록 없음";
                RxLabel(row, (x.Rating > 0 ? A3PlayerRate(x.Rating) : "기록 없음") + " / " + back, 14f, DimColor, false, 1.1f, true);
                RxBar(RxStack(row, 1f, 12f), x.Score / 100f, A3Win, 8f);
                RxLabel(row, x.Score + "점", 16f, A3Win, true, .6f, true);
            }
        }

        private void A3MidCandidates(VisualElement host, MidRecap.Depth[] weak)
        {
            var picks = MidRecap.Candidates(Rx.Data, weak.Take(3), 2, A3MidPrice, A3MidBudget());
            if (picks.Length == 0 && (weak.Length == 0 || !A3MidHasApp)) return;
            var card = A3MidCard(host, "자리마다 볼 선수", picks.Length > 0 ? "영입 명단과 스카우트 보고서" : null);
            foreach (var c in picks)
            {
                var p = c.Player;
                var row = A3MidMan(card, p, p.Name, A3Join(MidRecap.SpotName(c.Spot), p.Age > 0 ? p.Age + "세" : null, p.ClubName));
                RxLabel(row, A3Range(p.ValueMin, p.ValueMax) ?? "", 14f, TextColor, true, 1f, true);
                if (c.Grade != null) A3MidPill(row, c.Grade, MidRecap.GradeOrder(c.Grade) < 6 ? A3Win : A3Gold);
                else if (c.OnList) A3MidPill(row, "명단", SeasonGold);
            }
            if (picks.Length == 0) A3MidText(card, "이 자리와 우리 팀 수준에 맞는 선수가 영입 명단과 스카우트 보고서에 아직 없어요.", 16f, TextColor);
            if (A3MidHasApp) RxButton(RxLine(card, RxRow, 4f), "야고비에서 추천 후보 보기  ›", A3MidOpenApp, false, 1f);
        }

        private void A3MidRoom(VisualElement host, bool money)
        {
            var men = MidRecap.Unused(Rx.Data).Where(p => p.LoanIn != true && A3WageValue(p) > 0).Take(4).ToArray();
            if (men.Length == 0) return;
            var card = A3MidCard(host, "돈과 자리 만들기", "전반기 200분 미만");
            foreach (var p in men)
            {
                var row = A3MidMan(card, p, p.Name, A3Join(p.Minutes + "분", p.ContractEnd.HasValue ? "계약 " + p.ContractEnd.Value.ToString("yyyy.MM") : null));
                RxLabel(row, "주급 " + A3Wage(p), 16f, TextColor, true, 1f, true);
            }
            double saved = men.Sum(p => A3WageValue(p) ?? 0);
            string total = money && Rx.Data.WageBudgetRemaining is double room
                ? $"{men.Length}명을 정리하면 주급 여유가 {A3Money(room)}에서 {A3Shown(room * A3MoneyRate() + saved)}로 늘어요"
                : $"{men.Length}명의 주급을 합치면 {A3Shown(saved)}예요";
            A3MidText(card, total, 16f, A3Win, true);
        }
    }
}
