using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Runtime.CompilerServices;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // xi-note-infm-v1 (jacob 12-23 "시즌결산에는 베스트11 2-3줄 평도"): chapter 3 shows a card per best-XI player with the same note as
    // the app (XiNote.cs = live/mod-xinote.js), the special ones first and wider, the recap's own grade stamp and its first reason.
    // xi-note-infm-v1b: the eleven written together (no repeated sentence), special cards two across, the grade's two reasons.
    // xi-note-infm-v1d (jacob 12-23 "저 스텟 저거는 없애자 · 넘 정신없다 · 옆에 그래프랑"): no attribute sheet or month bars;
    // a long card is a short card with a bigger face, name and stamp and a longer note.
    internal sealed partial class ReportPanel
    {
        private ConditionalWeakTable<RecapRcx, XiNote.Season> _a3XiNotes;

        private Dictionary<string, string> _a3XiSlots;

        private PlayerSeason[] A3XiPlayers()
        {
            var pitch = Rx.Doc.Sections.Where(s => s.Id == "lineup").SelectMany(s => s.Blocks).OfType<Pitch>().Where(t => t.Lines.Count > 0)
                .OrderByDescending(t => (t.Caption ?? "").Contains("베스트") || (t.Caption ?? "").IndexOf("best", StringComparison.OrdinalIgnoreCase) >= 0)
                .FirstOrDefault();
            if (pitch == null) return Array.Empty<PlayerSeason>();
            var byName = Rx.Data.Players.Where(p => p != null && A3UsableName(p.Name)).GroupBy(p => p.Name, StringComparer.Ordinal)
                .Where(g => g.Count() == 1).ToDictionary(g => g.Key, g => g.First(), StringComparer.Ordinal);
            // form-pc-v1: each card names the slot the pitch above shows him in (Laird stood at DR but his card said DL).
            _a3XiSlots = pitch.Lines.Where(l => l != null).SelectMany(l => l).Where(s => s?.Name != null && !string.IsNullOrEmpty(s.Position))
                .GroupBy(s => s.Name, StringComparer.Ordinal).ToDictionary(g => g.Key, g => g.First().Position, StringComparer.Ordinal);
            return pitch.Lines.Where(l => l != null).Reverse().SelectMany(l => l.Where(s => s != null).OrderBy(s => s.X))
                .Select(s => byName.TryGetValue(s.Name ?? "", out var p) ? p : null).Where(p => p != null).Distinct().Take(11).ToArray();
        }

        private void A3XiNotes(VisualElement host, A3MeritBoard review)
        {
            if (LiveMatch.LiveNow || Rx.Data.Unavailable.Contains("players")) return;
            var xi = A3XiPlayers();
            if (xi.Length < 5) return;
            var season = (_a3XiNotes ??= new()).GetValue(Rx, owner => new XiNote.Season(owner.Data, LiveHub.StatsFor(owner.Data.Date), pounds => A3Money(pounds)));
            // xi-note-v1b: the eleven are written together so no two cards say the same thing the same way.
            var plan = XiNote.Plan(season, xi);
            var notes = xi.Select((p, i) => (p, i, n: plan.TryGetValue(p, out var n) ? n : XiNote.For(season, p)))
                .OrderBy(x => XiNote.Rank(x.n.Tag)).ThenBy(x => x.i).ToArray();
            // The special players get a row of their own, two across; the rest follow in narrower cards.
            int wide = A3Columns >= 3 ? 2 : 1, most = A3Columns >= 3 ? 4 : A3Columns == 2 ? 2 : 1;
            if (_a3Rec != null) { A3RecXiNotes(host, notes, season, review, wide, most); return; }   // recap-draw-v8
            var card = RxCard(host, "베스트 11 평", host.childCount == 0 ? 0f : RxGap, "MVP · 득점왕 · 도움왕 · 올해의 발견은 길게");
            // xi-note-v1c: the rest fill whole rows (7 cards = 4 + 3, every row stretched), as in the app.
            void Rows((PlayerSeason p, int i, XiNote.Note n)[] list, int across, bool fill)
            {
                for (int start = 0; start < list.Length; start += across)
                {
                    var row = RxLine(card, 0f, card.childCount == 0 ? 0f : RxGap);
                    row.style.alignItems = new StyleEnum<Align>(Align.Stretch);
                    for (int j = 0; j < across && (!fill || start + j < list.Length); j++)
                    {
                        var box = RxStack(row, 1f, j == 0 ? 0f : RxGap);   // without fill, an empty box keeps the last row's widths
                        if (start + j < list.Length) A3XiCard(box, list[start + j].p, list[start + j].n, season, review);
                    }
                }
            }
            var rest = notes.Where(x => !x.n.Long).ToArray();
            int k = rest.Length <= 4 ? Math.Max(1, rest.Length) : (int)Math.Ceiling(rest.Length / Math.Ceiling(rest.Length / 4.0));
            Rows(notes.Where(x => x.n.Long).ToArray(), wide, false);
            Rows(rest, Math.Min(k, most), true);
        }

        // recap-draw-v8: the same cards, the same rows, recorded for the painter (BoardArt.RecapPages.cs PageCards).
        private void A3RecXiNotes(VisualElement host, (PlayerSeason p, int i, XiNote.Note n)[] notes, XiNote.Season season, A3MeritBoard review, int wide, int most)
        {
            var cards = new List<BoardArt.XiCard>();
            var rows = new List<(int[], int)>();
            void Rows((PlayerSeason p, int i, XiNote.Note n)[] list, int across, bool fill)
            {
                for (int start = 0; start < list.Length; start += across)
                {
                    var row = new List<int>();
                    for (int j = start; j < Math.Min(list.Length, start + across); j++) { row.Add(cards.Count); cards.Add(A3XiCardData(list[j].p, list[j].n, review)); }
                    rows.Add((row.ToArray(), fill ? row.Count : across));
                }
            }
            var rest = notes.Where(x => !x.n.Long).ToArray();
            int k = rest.Length <= 4 ? Math.Max(1, rest.Length) : (int)Math.Ceiling(rest.Length / Math.Ceiling(rest.Length / 4.0));
            Rows(notes.Where(x => x.n.Long).ToArray(), wide, false);
            Rows(rest, Math.Min(k, most), true);
            A3RecAdd(host, new BoardArt.PageBox
            {
                Kind = BoardArt.BoxKind.Cards, Title = "베스트 11 평", Hint = "MVP · 득점왕 · 도움왕 · 올해의 발견은 길게",
                Cards = cards.ToArray(), CardRows = rows.ToArray()
            });
        }

        private BoardArt.XiCard A3XiCardData(PlayerSeason p, XiNote.Note note, A3MeritBoard review)
        {
            MeritPlayer merit = null;
            review?.ByPlayer.TryGetValue(p, out merit);
            bool graded = merit != null && !string.IsNullOrEmpty(merit.Grade) && merit.Score.HasValue;
            return new BoardArt.XiCard
            {
                Face = p.Name, Tag = p.SquadNumber is int shirt && shirt > 0 ? shirt.ToString() : StringInfo.GetNextTextElement(p.Name.Trim()),
                Name = p.Name, Chip = note.Tag, Long = note.Long, Text = note.Text,
                Info = A3XiInfo(p),
                Grade = graded ? merit.Grade : null, Score = graded ? merit.Grade + "  " + A3MeritScore(merit) + "점" : null,
                // the painter's letters have no full-width ＋/－: the same signs, in the letters it has
                Why = graded ? XiNote.WhyLines(merit).Select(w => w.Replace('＋', '+').Replace('－', '−')).ToArray() : Array.Empty<string>()
            };
        }

        private string A3XiInfo(PlayerSeason p) => string.Join(" · ", new[] { _a3XiSlots != null && _a3XiSlots.TryGetValue(p.Name, out var slot) ? slot : p.Position, p.Age > 0 ? p.Age + "세" : null,
            p.Appearances + "경기", p.Goals > 0 ? p.Goals + "골" : null, p.Assists > 0 ? p.Assists + "도움" : null,
            p.AverageRating is > 0 and <= 10 ? "평점 " + A3PlayerRate(p.AverageRating) : null }.Where(s => !string.IsNullOrEmpty(s)));

        private void A3XiCard(VisualElement box, PlayerSeason p, XiNote.Note note, XiNote.Season season, A3MeritBoard review)
        {
            box.style.backgroundColor = new StyleColor(note.Long ? Color.Lerp(RxSurface.TileBg, SeasonGold, .10f) : RxSurface.TileBg);
            if (note.Long) { box.style.borderLeftColor = new StyleColor(SeasonGold); box.style.borderLeftWidth = new StyleFloat(RxUnit(3f)); }
            Pad(box, RxUnit(12f), RxUnit(10f));
            var head = RxLine(box, note.Long ? 60f : 50f);
            A3PlayerFace(head, p, note.Long ? 52f : 42f);
            var who = RxStack(head, 1f, 6f);
            var nameRow = RxLine(who, 26f);
            RxLabel(nameRow, p.Name, note.Long ? 18f : 16f, TextColor, true).tooltip = p.Name;
            if (note.Tag != "")
            {
                var chip = RxLabel(nameRow, " " + note.Tag + " ", 14f, BoxBg, true, 0f);
                chip.style.backgroundColor = new StyleColor(SeasonGold);
                chip.style.marginLeft = new StyleLength(RxUnit(6f));
            }
            RxLabel(RxLine(who, 20f), A3XiInfo(p), 14f, DimColor);
            MeritPlayer merit = null;
            review?.ByPlayer.TryGetValue(p, out merit);
            bool graded = merit != null && !string.IsNullOrEmpty(merit.Grade) && merit.Score.HasValue;
            if (graded) RxLabel(head, merit.Grade + "  " + A3MeritScore(merit) + "점", note.Long ? 18f : 16f, A3GradeColor(merit.Grade), true, 0f, true);
            var text = RxLabel(RxLine(box, 0f, 6f), note.Text, note.Long ? 16f : 15f, TextColor);
            text.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
            text.parent.style.height = new StyleLength(StyleKeyword.Auto);
            // 왜 이 등급 (xi-note-v1c): the part that earned the most of its points (＋) and the one that earned the least (－).
            var why = graded ? XiNote.WhyLines(merit) : Array.Empty<string>();
            if (why.Length > 0) RxLabel(RxLine(box, 20f, 6f), "왜 " + merit.Grade + "?", 14f, TextColor, true);
            for (int i = 0; i < why.Length; i++)
            {
                var foot = RxLabel(RxLine(box, 0f, 2f), why[i], 14f, why[i].StartsWith("－") ? new Color(.94f, .54f, .48f) : DimColor);
                foot.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
                foot.parent.style.height = new StyleLength(StyleKeyword.Auto);
            }
        }
    }
}
