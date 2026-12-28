using System;
using System.Collections.Generic;
using System.Globalization;
using UnityEngine;

namespace SeasonReview
{
    // fm-board-v2: which drawn card a page of the board becomes. The page may come from the Yagobi app or from the plugin's own reads;
    // null = this one keeps the plain card (letters missing from the pack, or two lines of figures no drawn card shows).
    internal sealed partial class ReportPanel
    {
        // Made again only when something it is made from changed; the 200 ms paint asks for it every time.
        private BoardArt.Card ArtCard(ArtBoard a, InfoView d, BoardModel page, bool one)
        {
            string from = (one ? "one|" : "") + page.Revision.ToString(CultureInfo.InvariantCulture) + "|" + _deskMinute + "|" + _deskHs + ":" + _deskAs + "|" + (d.MineHome ? "h" : "a") + "|" + _boardCount + "/" + _boardIndex;
            if (ReferenceEquals(a.From, page) && a.CardStamp == from) return a.Card;
            a.From = page; a.CardStamp = from;
            var card = a.Art.Can(_deskMinute) ? MakeArtCard(a.Art, d, page) : null;
            if (card == null && a.PlainNotes < 10) { a.PlainNotes++; NotePlain(a.Art, page); }
            if (card is BoardArt.Table table) table.Badges = Array.TrueForAll(table.Teams, t => t.Us ? a.CrestTex[0] != null || a.CrestJob != null : HasBadge(a, t.Name));
            else if (card is BoardArt.Grounds grounds) grounds.Badges = Array.TrueForAll(grounds.Games, g => HasBadge(a, g.Home) && HasBadge(a, g.Away));
            if (card != null) { var tone = ArtTone(d.BoardLook); if (one) tone = OpenTone(tone); LargePhoto(a, card, tone);
                if (one) { if (card.Photo != null && a.Own.TryGetValue(PhotoKey(tone, card.Photo), out var tried) && tried == null) card.Photo = null; card.Stretch(); } }   // board-tall-v1: only a photo that can be drawn keeps the field at the right
            if (card != null && page.Kind is not ("note" or "strip" or "half") && _boardIndex < _boardCount) { card.Turn = _boardIndex; card.Turns = _boardCount; }
            return a.Card = card;
        }

        // Says why a card is the plain one, with the letters the pack lacks, so that the log can tell.
        private void NotePlain(BoardArt art, BoardModel page)
        {
            string all = _deskMinute + page.Tag + page.Top + page.Main + page.Sub + page.A + page.B, rare = "";
            for (int i = 0; i < page.Rows; i++) all += page.Row[i].A + page.Row[i].K + page.Row[i].B;
            if (page.Pic is { } p)
            {
                all += p.Big + p.Unit + string.Concat(p.Words); foreach (var c in p.Plates) all += c.Over + c.Said + c.After;
                foreach (var m in p.Men) all += m.Name + m.Value + m.Unit; foreach (var m in p.Some) all += m.Name + m.Value + m.Unit; foreach (var r in p.Rails) all += r.Name + r.Value;
            }
            foreach (char ch in all) if (rare.Length < 40 && !art.Whole(ch.ToString())) rare += " U+" + ((int)ch).ToString("X4");
            try { Plugin.L.LogInfo("[board-art] plain card: " + page.Key + rare); } catch (Exception) { }
        }

        // panel-photo-v1: a card about one man shows him large on the panel, as the goal card does. Without a photo it keeps his shirt at the left and our badge.
        private static void LargePhoto(ArtBoard a, BoardArt.Card card, BoardArt.Tone tone)
        {
            string Seen(string who) => Has(who) && !(a.Own.TryGetValue(PhotoKey(tone, who), out var tried) && tried == null) && ArtPhoto(who, out _)?.Bytes != null ? who : null;
            switch (card)
            {
                case BoardArt.Solo { Pair: false } s: s.Photo = Seen(s.One.Who); break;
                case BoardArt.Squad { Men: { Length: 1 } } s when s.Cells.Length > 0: s.Photo = Seen(s.Men[0].Who); break;
                case BoardArt.Story { Booked: true } s: s.Photo = Seen(s.Who); if (s.Photo != null) s.Who = null; break;
                case BoardArt.Proof { Shows: BoardArt.OneMan m } p: p.Photo = Seen(m.Man.Who); m.Large = p.Photo != null; break;
            }
        }

        private BoardArt.Card MakeArtCard(BoardArt art, InfoView d, BoardModel page)
        {
            if (!art.Can(page.Tag) || !art.Can(page.Top) || !art.Can(page.Main) || !art.Can(page.Sub) || !art.Can(page.A) || !art.Can(page.B)) return null;
            for (int i = 0; i < page.Rows; i++) if (!art.Can(page.Row[i].A) || !art.Can(page.Row[i].K) || !art.Can(page.Row[i].B)) return null;
            if (page.Kind is "flow" or "half" or "race" && ArtFlow(page) is { } flow) return flow;
            if (page.Pic != null && ArtPicture(art, page) is { } proof) return proof;
            if (page.Scores != null && page.Rows > 0 && ArtHalf(page) is { } half) return half;
            if (Has(page.A) && Has(page.B)) return Risen(ArtDuel(page, d));
            if (page.Kind == "rank" && ArtTable(page, d) is { } table) return table;
            if (page.Kind == "other" && page.Rows > 0) return ArtGrounds(page);
            if (page.Kind != "note" && !page.Tiles && ArtSquad(page) is { } squad) return squad;
            return page.Pair ? null : ArtStory(page, d);
        }

        private static bool Has(string s) => !string.IsNullOrEmpty(s);

        // The key of a page without the number that keeps two of a kind apart.
        private static string ArtKey(BoardModel page) { int cut = page.Key.IndexOf('/'); return cut < 0 ? page.Key : page.Key.Substring(0, cut); }

        private static string ArtFace(string name) => LiveHub.FaceByName(name) != null ? name.Trim() : null;

        private BoardArt.Flow ArtFlow(BoardModel page)
        {
            if (page.Samples == 0 || !TryWholeMinute(_deskMinute, out int minute)) return null;
            var c = new BoardArt.Flow { Tag = page.Tag, Now = minute, Spread = page.Kind == "race", Bars = new float[page.Samples] };
            Array.Copy(page.Values, c.Bars, page.Samples);
            if (!c.Speaks) return null;
            c.From = page.Kind == "race" ? 0 : page.From >= 0 ? page.From : page.Samples >= 18 ? Math.Max(0, (minute + 4) / 5 - page.Samples) : 0;
            // "최근 10분 · 우리 쪽 흐름" above, "슈팅 4 대 1" below.
            string span = "", words = "";
            foreach (var raw in (page.Top ?? "").Split('·'))
            {
                string part = raw.Trim();
                if (part.StartsWith("최근", StringComparison.Ordinal)) span = part.Replace(" 기대 득점", ""); else if (part.Length > 0 && words == "") words = part;
            }
            bool pair = Has(page.A) && Has(page.B);
            int side = pair ? ArtLean(page.A, page.B) : 0;
            c.Head = words != "" ? words : side > 0 ? "우리 쪽 흐름" : side < 0 ? "상대 쪽 흐름" : "팽팽한 흐름";
            c.Sub = pair ? (span + " " + page.Main + " " + page.A + " 대 " + page.B).Trim() : page.Main ?? "";
            c.Goals = page.Goals ?? Array.Empty<BoardArt.Goal>();
            return c;
        }

        // The number a figure starts with: "58%", "+0.4", "6위" (smaller places are better, so they are not compared).
        private static bool ArtNumber(string s, out double v)
        {
            v = 0; s = (s ?? "").Trim().Replace('−', '-'); int n = 0;
            while (n < s.Length && (s[n] is >= '0' and <= '9' or '.' || n == 0 && s[n] is '+' or '-')) n++;
            return n > 0 && double.TryParse(s.Substring(0, n), NumberStyles.Float, CultureInfo.InvariantCulture, out v);
        }

        private static int ArtLean(string a, string b)
        {
            if (!ArtNumber(a, out double x) || !ArtNumber(b, out double y)) return 0;
            return a.EndsWith("위", StringComparison.Ordinal) ? y.CompareTo(x) : x.CompareTo(y);
        }

        // What a figure was when its card was last up: a card that comes back counts on from there and says by how much it rose.
        // Both are fixed when the card comes in; a figure that changes while it stands changes nothing else on it.
        private readonly Dictionary<string, (string Was, string Up, string Now, DateTime Turn)> _duelSeen = new(StringComparer.Ordinal);
        private (string Key, int Goals, DateTime Turn, int Lean, string Tag) _duelHeld;
        private string _duelMatch;
        private BoardArt.Card Risen(BoardArt.Duel c)
        {
            if (c.Turned) return c;   // the figures seen before were ours first
            int cut = c.Tag.IndexOf(" · ", StringComparison.Ordinal); string key0 = cut > 0 ? c.Tag.Substring(0, cut) : c.Tag;
            string match = LiveMatch.MatchNow is { } m ? m.date + "|" + m.home + "|" + m.away : null;
            if (_duelMatch != match) { _duelMatch = match; _duelSeen.Clear(); }
            if (_duelHeld.Key == key0 && _duelHeld.Turn == _infoPageAt && _duelHeld.Goals == Whole(_deskHs) * 100 + Whole(_deskAs)) { c.Lean = _duelHeld.Lean; c.Tag = _duelHeld.Tag; }
            else _duelHeld = (key0, Whole(_deskHs) * 100 + Whole(_deskAs), _infoPageAt, c.Lean, c.Tag);
            (c.WasA, c.UpA) = One(key0 + "|a", c.A); (c.WasB, c.UpB) = One(key0 + "|b", c.B);
            return c;

            (string, string) One(string key, string now)
            {
                bool known = _duelSeen.TryGetValue(key, out var old);
                if (known && old.Turn == _infoPageAt) { _duelSeen[key] = (old.Was, old.Up, now, old.Turn); return (old.Was?.Length == now.Length ? old.Was : null, old.Up); }
                string was = known ? old.Now : null, up = null;
                if (was == null || !Plain(was) || !Plain(now) || !ArtNumber(was, out double x) || !ArtNumber(now, out double y) || y <= x + 1e-6) was = null;
                else { up = (y - x).ToString(now.IndexOf('.') >= 0 ? "0.00" : "0", CultureInfo.InvariantCulture); if (was.Length != now.Length) was = null; }
                _duelSeen[key] = (was, up, now, _infoPageAt);
                return (was, up);
            }
            static bool Plain(string s) { foreach (char ch in s) if (ch is not (>= '0' and <= '9' or '.')) return false; return s.Length > 0; }   // 58% goes up and down all the time
        }

        private BoardArt.Duel ArtDuel(BoardModel page, InfoView d)
        {
            string top = page.Top ?? ""; int cut = top.IndexOf(" / ", StringComparison.Ordinal);
            var c = new BoardArt.Duel
            {
                Tag = page.Kind == "stat" && ArtKey(page) is "stat" or "base" && Has(page.Main) ? page.Main : page.Tag, A = page.A, B = page.B, Lean = ArtLean(page.A, page.B),
                Us = cut > 0 ? top.Substring(0, cut) : "우리", Them = cut > 0 ? top.Substring(cut + 3) : "상대"
            };
            // More or fewer goals than the chances were worth: the web card says it beside the name of the figure.
            if (!page.Away && c.Tag == "기대 득점" && int.TryParse(d.MineHome ? _deskHs : _deskAs, NumberStyles.None, CultureInfo.InvariantCulture, out int goals) && ArtNumber(page.A, out double worth) && Math.Abs(goals - worth) >= .4)
                c.Tag += " · 기대보다 " + Math.Abs(goals - worth).ToString("0.00", CultureInfo.InvariantCulture) + "골 " + (goals > worth ? "더 넣음" : "덜 넣음");
            var lines = new List<BoardArt.Duel.Line>(3);
            for (int i = 0; i < page.Rows; i++)
            {
                var row = page.Row[i]; string name = row.K is "줄" or "비율" ? "" : row.K == "유효 슛" ? "유효" : row.K == "점유율" ? "점유" : row.K; float share = row.Share;
                if (share < 0 && ArtNumber(row.A, out double x) && ArtNumber(row.B, out double y) && x >= 0 && y >= 0 && x + y > 0 && name != "") share = (float)(100 * x / (x + y));
                if (share < 0)
                {
                    if (Has(row.A)) lines.Add(new BoardArt.Duel.Line { Side = 1, A = row.A });
                    if (Has(row.B)) lines.Add(new BoardArt.Duel.Line { Side = 2, A = row.B });
                    continue;
                }
                lines.Insert(name == "" ? 0 : lines.Count, new BoardArt.Duel.Line { Name = name, A = row.A, B = row.B, Share = share });
            }
            if (lines.Count > 3) lines.RemoveRange(3, lines.Count - 3);
            c.Lines = lines.ToArray();
            if (page.Away) c.Turn2Home();
            return c;
        }

        // half-fm-v1: the page sends the score and the figures home side first.
        private static BoardArt.Card ArtHalf(BoardModel page)
        {
            var lines = new BoardArt.Half.Line[page.Rows];
            for (int i = 0; i < lines.Length; i++)
            {
                var row = page.Row[i];
                if (!ArtNumber(row.A, out double x) || !ArtNumber(row.B, out double y)) return null;
                lines[i] = new BoardArt.Half.Line { Name = row.K, A = row.A, B = row.B, X = (float)x, Y = (float)y };
            }
            return new BoardArt.Half { Tag = Has(page.Main) ? page.Tag + " · " + page.Main : page.Tag, Score = page.Scores, Away = page.Away, Lines = lines };
        }

        private static string Digits(string s) { int n = 0; s = (s ?? "").Trim(); while (n < s.Length && s[n] is >= '0' and <= '9') n++; return s.Substring(0, n); }

        private static BoardArt.Card ArtTable(BoardModel page, InfoView d)
        {
            var teams = new BoardArt.Table.Team[page.Rows]; string place = "";
            for (int i = 0; i < teams.Length; i++)
            {
                var row = page.Row[i]; bool us = row.Mark; string at = Digits(row.A);
                if (us) place = at;
                teams[i] = new BoardArt.Table.Team { Place = at, Name = row.K, Points = Digits(row.B) is { Length: > 0 } points ? points : row.B, Us = us, Ink = 0x6b5a80 };
            }
            return place == "" ? null : new BoardArt.Table { Tag = page.Tag, Place = place, Teams = teams };
        }

        private static BoardArt.Card ArtGrounds(BoardModel page)
        {
            var games = new BoardArt.Grounds.Game[page.Rows];
            for (int i = 0; i < games.Length; i++)
            {
                var row = page.Row[i];
                string[] brief = Has(row.More) ? row.More.Split('|') : null; if (brief is not { Length: 2 } || !Has(brief[0]) || !Has(brief[1])) brief = null;
                games[i] = new BoardArt.Grounds.Game { Home = row.A, SayHome = brief?[0], SayAway = brief?[1], Score = row.K.Replace(" – ", " : "), Away = row.B, Lit = row.Mark,
                    Ink = InFmLook.Rgb(BoardColor(row.C1, ArtInk(0x8b5cc4))), Ink2 = InFmLook.Rgb(BoardColor(row.C2, ArtInk(0x8b5cc4))) };
            }
            // "다른 경기장 · 순위 경쟁": the place is the headline, the rest stands under it.
            string head = Has(page.Top) ? page.Top : "다른 경기장", sub = page.Sub ?? ""; int cut = head.IndexOf(" · ", StringComparison.Ordinal);
            if (cut > 0) { string rest = head.Substring(cut + 3); head = head.Substring(0, cut); if (sub == "") sub = rest; }
            return new BoardArt.Grounds { Tag = page.Tag, Head = head, Sub = sub, Games = games };
        }

        // Rows that are players with a condition, or with a booking.
        private static BoardArt.Card ArtSquad(BoardModel page)
        {
            string key = ArtKey(page);
            if (page.Rows == 0 || key is not ("tired" or "cond" or "subs" or "pkorder" or "etfit" or "card") || key == "card" && page.Rows == 1) return null;
            var men = new BoardArt.Squad.Man[page.Rows];
            for (int i = 0; i < men.Length; i++)
            {
                var row = page.Row[i]; string value = row.B ?? ""; bool fit = value.EndsWith("%", StringComparison.Ordinal) && ArtNumber(value, out _);
                ArtNumber(value, out double part);
                bool booked = !fit && (key == "card" || value.StartsWith("경고", StringComparison.Ordinal));
                if (!fit && !booked) return null;
                men[i] = new BoardArt.Squad.Man { Name = row.K, Who = ArtFace(row.Who) ?? row.K, No = ShirtNo(row.No), Shirt = InFmLook.Rgb(BoardColor(page.C1, ArtInk(0x7a2a9a))), Value = booked && !value.StartsWith("경고", StringComparison.Ordinal) ? (value + " 경고").Trim() : value,
                    Lead = fit && key == "tired" ? "체력" : null, Part = fit ? (float)part : -1f, Ink = fit ? BoardArt.Squad.Fitness((float)part) : 0xfacc15 };
            }
            var card = new BoardArt.Squad { Tag = page.Tag, Men = men };
            if (men.Length == 1 && key == "tired" && Has(page.Row[0].More))
            {   // one man alone: his place and figures stand at the right, with what to do about him
                card.Cells = Array.ConvertAll(page.Row[0].More.Split(';'), s => { int cut = s.IndexOf('|'); return new BoardArt.Story.Figure { Name = s.Substring(0, cut), Value = s.Substring(cut + 1) }; });
                if (men[0].Part >= 0f) card.Word = men[0].Part <= 60f ? "많이 지쳤어요 · 교체를 생각해 보세요" : "지쳐 가요 · 남은 시간 지켜보세요";
            }
            return card;
        }

        private BoardArt.Card ArtStory(BoardModel page, InfoView d)
        {
            TryWholeMinute(_deskMinute, out int minute);
            string key = ArtKey(page), tag = page.Tag ?? "", top = page.Top ?? "", main = page.Main ?? "", sub = page.Sub ?? "";
            string face = page.Image != null && page.Image.StartsWith("face:", StringComparison.Ordinal) ? ArtFace(page.Image.Substring(5)) : null;
            bool note = page.Kind == "note", goal = note && _deskStoryGoal && !(tag + top).Contains("실점", StringComparison.Ordinal);
            var c = new BoardArt.Story { Tag = tag, Head = main != "" ? main : top, Now = minute, Home = d.MineHome, Major = goal };
            if (main == "") top = "";
            c.Sub = top != "" && sub != "" && !sub.Contains(top, StringComparison.Ordinal) ? top + " · " + sub : sub != "" ? sub : top;
            if (note)
            {
                // The note's own title goes to the first line, its reason has the second for itself.
                if (top != "" && top.Length <= 22) { c.Tag = tag == "이야기" || top.StartsWith(tag, StringComparison.Ordinal) ? top : tag + " · " + top; c.Sub = sub; }
            }
            if (_deskHs != null && _deskAs != null && Whole(_deskHs) >= 0 && Whole(_deskAs) >= 0)
            {
                c.Score = new[] { _deskHs, _deskAs };
                if (LiveMatch.MatchNow is { } m) c.Goals = LocalGoals(m, d.MineHome);
            }

            if (page.Kind == "card" && page.Rows == 1)
            {
                var row = page.Row[0];
                c.Head = row.K; c.Who = face ?? row.K; c.Booked = true;
                c.Sub = (Has(row.B) ? row.B + "에 " : "") + "경고 · 한 장 더면 퇴장";
                if (minute is > 0 and < 90) c.Figures = new[] { new BoardArt.Story.Figure { Value = ScoreText(90 - minute), Name = "남은 분" } };
                return c;
            }
            int rest = key == "late" ? main.IndexOf("남은 ", StringComparison.Ordinal) : -1;
            if (rest >= 0 && Digits(main.Substring(rest + 3)) is { Length: > 0 } left && int.TryParse(left, out int minutes) && minutes is > 0 and <= 90)
            {
                // The ring says how long is left; the words keep the rest.
                c.Ring = 100f * (90 - minutes) / 90f; c.InRing = left + "분";
                string state = main.Substring(0, rest).TrimEnd(' ', '·');
                c.Head = state != "" ? state : "남은 " + left + "분"; c.Sub = Has(sub) ? sub : top;
                return c;
            }
            int plus = key == "late" ? (_deskMinute ?? "").IndexOf('+') : -1;
            if (plus > 0 && Digits(_deskMinute.Substring(plus + 1)) is { Length: > 0 })
            {   // stoppage time: no one knows how long is left, so the ring is full and only says 90+
                c.Ring = 100f; c.InRing = "90+"; c.Sub = Has(sub) ? sub : top;
                return c;
            }
            if (page.Samples > 0 && note)
            {
                // The last ratings of a player, today's at the end: 5 is the floor.
                c.Columns = new float[page.Samples];
                for (int i = 0; i < c.Columns.Length; i++) c.Columns[i] = Mathf.Clamp((page.Values[i] - 5f) * 22f, 6f, 100f);
                c.Photo = face;
                return c;
            }
            c.Photo = face;
            if (page.Rows == 0 || goal) return c;
            // Short figures stand side by side (the lit one large at the left); longer ones become a little list.
            bool brief = page.Tiles || note, bars = false;
            for (int i = 0; i < page.Rows; i++) { brief &= (page.Row[i].B ?? "").Length <= 6 && page.Row[i].K.Length <= 6; bars |= page.Row[i].Share >= 0; }
            if (!brief || bars)
            {
                c.List = new BoardArt.Story.Entry[page.Rows];
                for (int i = 0; i < c.List.Length; i++) { var row = page.Row[i]; c.List[i] = new BoardArt.Story.Entry { Name = Has(row.K) ? row.K : row.A, Value = row.B ?? "", Lit = row.Mark, Share = row.Share }; }
                return c;
            }
            var figures = new List<BoardArt.Story.Figure>(3);
            for (int i = 0; i < page.Rows; i++)
            {
                var row = page.Row[i];
                if (row.Mark && c.Big == null) { c.Big = row.B; c.Unit = row.K; }
                else if (row.B != "0") figures.Add(new BoardArt.Story.Figure { Value = row.B, Name = row.K });
            }
            if (figures.Count > 0 || c.Big != null && face != null) c.Score = null;   // the figures are the picture; otherwise the score stands beside the large one
            c.Figures = figures.ToArray();
            return c;
        }
    }
}
