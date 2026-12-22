using System;
using System.Globalization;
using System.Text.Json;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // The packet contains released, display-ready values. No JsonElement, raw HTML or
        // game object survives the delivery. Only a visible picture can request a decode.
        private readonly record struct BoardRow(string A, string K, string B, string C1, string C2, float Share, bool Mark);
        private sealed class BoardModel
        {
            internal string Kind, Key, Tag, Top, Main, Sub, Image, A, B, C1, C2;
            internal int Rows, Samples, Revision;
            internal bool Pair, Major, Tiles;
            internal readonly BoardRow[] Row = new BoardRow[3];
            internal float[] Values;

            internal void Read(JsonElement card, string kind, int revision)
            {
                Kind = kind;
                Revision = revision;
                Tag = DeskString(card, "tag");
                Key = JsonStr(card, "key") ?? kind;
                Top = DeskString(card, "top");
                Main = DeskString(card, "main");
                Sub = DeskString(card, "sub");
                A = DeskString(card, "a");
                B = DeskString(card, "b");
                C1 = JsonStr(card, "c1");
                C2 = JsonStr(card, "c2");
                Major = DeskFlag(card, "major");
                Tiles = DeskFlag(card, "tiles");
                string image = JsonStr(card, "img");
                Image = image != null && (image.StartsWith("face:", StringComparison.Ordinal) ||
                    image.StartsWith("crest:", StringComparison.Ordinal)) ? image : "none";
                Rows = Samples = 0;
                Pair = false;
                if (card.TryGetProperty("rows", out var rows) && rows.ValueKind == JsonValueKind.Array)
                {
                    foreach (var r in rows.EnumerateArray())
                    {
                        if (Rows >= Row.Length) break;
                        if (r.ValueKind != JsonValueKind.Object) continue;
                        float p = r.TryGetProperty("p", out var bar) && bar.ValueKind == JsonValueKind.Number &&
                            bar.TryGetSingle(out float v) && float.IsFinite(v) ? Math.Clamp(v, 0, 100) : -1;
                        Row[Rows++] = new BoardRow(DeskString(r, "a"), DeskString(r, "k"), DeskString(r, "b"),
                            JsonStr(r, "c1"), JsonStr(r, "c2"), p, DeskFlag(r, "on"));
                    }
                }
                Samples = ReadSeries(card, "bars", 18);
            }

            internal int ReadSeries(JsonElement data, string name, int limit, int stride = 1, int offset = 0)
            {
                if (!data.TryGetProperty(name, out var series) || series.ValueKind != JsonValueKind.Array) return 0;
                Values ??= new float[24];
                int count = 0;
                foreach (var number in series.EnumerateArray())
                {
                    if (count == limit || number.ValueKind != JsonValueKind.Number ||
                        !number.TryGetSingle(out float v) || !float.IsFinite(v)) return 0;
                    Values[offset + stride * count++] = Math.Clamp(v, -100, 100);
                }
                return count;
            }
        }

        private BoardModel[] _boardCards;
        private BoardModel _boardNote, _boardStats, _boardFlash;
        private int _boardCount, _boardRevision;
        private bool _boardTable = true;
        private string _boardMatch;
        // board-cast-v1: "card key|token" from the producer: bring that card up next, once per token.
        private string _boardLead, _boardLeadDone;

        private bool ReadBoardDeck(JsonElement item)
        {
            var m = LiveMatch.MatchNow;
            if (m == null || JsonStr(item, "mid") != m.date + "|" + m.home + "|" + m.away ||
                !item.TryGetProperty("cards", out var cards) || cards.ValueKind != JsonValueKind.Array) return false;
            _boardMatch = JsonStr(item, "mid");
            _boardLead = JsonStr(item, "lead");
            _boardCards ??= new BoardModel[12];
            _boardCount = 0;
            _infoHasTable = false;
            foreach (var card in cards.EnumerateArray())
            {
                if (_boardCount >= _boardCards.Length) break;
                if (card.ValueKind != JsonValueKind.Object) continue;
                var kind = JsonStr(card, "k");
                if (kind is not ("stat" or "rank" or "flow" or "other" or "card" or "stake" or "half" or "race")) continue;
                var page = _boardCards[_boardCount] ??= new BoardModel();
                page.Read(card, kind, ++_boardRevision);
                if (page.Main == "" && page.Top == "" && page.Rows == 0 && page.Samples == 0 && page.A == "") continue;
                // Two cards of the same type must still get distinct rotation slots.
                for (int i = 0; i < _boardCount; i++)
                    if (_boardCards[i].Key == page.Key) { page.Key += "/" + _boardCount; break; }
                if (page.Tag == "") page.Tag = kind switch
                {
                    "stat" => "경기 기록", "rank" => "실시간 순위", "flow" => "경기 흐름",
                    "other" => "다른 경기", "stake" => "오늘 걸린 기록", "half" => "전후반", "race" => "기대 득점",
                    _ => "이야기"
                };
                _infoHasTable |= kind == "rank";
                _boardCount++;
            }
            if (_boardCount > 0) _boardStats = null;
            return true;
        }

        private bool AcceptDeskStory(JsonElement item, DateTime now)
        {
            if (!item.TryGetProperty("lines", out var lines) || lines.ValueKind != JsonValueKind.Array ||
                lines.GetArrayLength() == 0 || lines[0].ValueKind != JsonValueKind.Object) return false;
            string lead = DeskString(lines[0], "t");
            if (lead == "") return false;
            string title = DeskString(item, "title");
            string token = JsonStr(item, "noteEvent");
            string key = token ?? title + "|" + lead;
            bool fresh = _deskStoryId != key;
            if (fresh || token == null) _deskStoryUntil = now.AddSeconds(DeskLife(item, 12));
            _deskStoryId = key;
            _deskStoryGoal = DeskFlag(item, "noteGoal") || DeskFlag(item, "goalPin");
            var p = _boardNote ??= new BoardModel();
            p.Read(item, "note", ++_boardRevision);
            p.Key = "note";
            p.Major |= _deskStoryGoal || !string.IsNullOrEmpty(token) ||
                title.StartsWith("경고", StringComparison.Ordinal) || title.StartsWith("교체", StringComparison.Ordinal);
            _deskStoryNew |= fresh;
            if (p.Tag == "") p.Tag = "이야기";
            p.Top = p.Sub.Length > 0 && !char.IsDigit(p.Sub[0]) && !title.Contains(p.Sub, StringComparison.Ordinal)
                ? title + " · " + p.Sub : title;
            p.Main = lead;
            p.Sub = lines.GetArrayLength() > 1 && lines[1].ValueKind == JsonValueKind.Object ? DeskString(lines[1], "t") : "";
            if (item.TryGetProperty("rt", out var rt) && rt.ValueKind == JsonValueKind.Number &&
                rt.TryGetSingle(out float rating) && rating > 0 && rating <= 10 && !lead.Contains("평점", StringComparison.Ordinal))
                p.Top += " · 평점 " + rating.ToString("0.0", CultureInfo.InvariantCulture);
            if (item.TryGetProperty("tiles", out var tiles) && tiles.ValueKind == JsonValueKind.Array)
                foreach (var tile in tiles.EnumerateArray())
                {
                    if (p.Rows == 3) break;
                    if (tile.ValueKind == JsonValueKind.Object)
                        p.Row[p.Rows++] = new BoardRow("", DeskString(tile, "l"), DeskString(tile, "v"), null, null, -1, false);
                }
            if (!item.TryGetProperty("gfx", out var g) || g.ValueKind != JsonValueKind.Object) return true;
            switch (JsonStr(g, "k"))
            {
                case "form":
                    p.Samples = p.ReadSeries(g, "v", 12);
                    break;
                case "line":
                    int n = p.ReadSeries(g, "a", 12, 2);
                    if (n >= 2 && p.ReadSeries(g, "b", 12, 2, 1) == n)
                    {
                        p.Samples = n * 2;
                        p.Pair = true;
                        p.Sub = DeskString(g, "al") + "   " + DeskString(item, "big") + "   " + DeskString(g, "bl");
                    }
                    break;
                case "bars":
                    if (!g.TryGetProperty("rows", out var bars) || bars.ValueKind != JsonValueKind.Array) break;
                    p.Rows = 0;
                    float high = 1;
                    foreach (var r in bars.EnumerateArray())
                    {
                        if (p.Rows >= 3) break;
                        if (r.ValueKind != JsonValueKind.Object || !r.TryGetProperty("n", out var value) ||
                            value.ValueKind != JsonValueKind.Number || !value.TryGetInt32(out int count) || count < 0) continue;
                        p.Row[p.Rows++] = new BoardRow("", DeskString(r, "l"), ScoreText(count), null, null, count, r.TryGetProperty("me", out _));
                        high = Math.Max(high, count);
                    }
                    for (int i = 0; i < p.Rows; i++)
                        p.Row[i] = p.Row[i] with { Share = 100 * p.Row[i].Share / high };
                    break;
            }
            return true;
        }

        // When web delivery is unavailable, show only released local numbers.
        // No second league-table scan or history buffer runs alongside the producer.
        private void SampleBoardStats(bool mineHome)
        {
            var p = _boardStats ??= new BoardModel { Kind = "stat", Key = "stat", Tag = "경기 기록", Main = "기대 득점",
                Image = "none", Sub = "", Rows = 3 };
            p.Revision = ++_boardRevision;
            string home = InfoClub(_infoHomeRaw), away = InfoClub(_infoAwayRaw);
            p.Top = mineHome ? home + " / " + away : away + " / " + home;
            p.A = StatSide(_infoStatBuf[0], mineHome);
            p.B = StatSide(_infoStatBuf[0], !mineHome);
            for (int i = 0; i < 3; i++)
            {
                var s = _infoStatBuf[i + 1];
                float share = s.Both && s.Home + s.Away > 0 ? (float)(100 * (mineHome ? s.Home : s.Away) / (s.Home + s.Away)) : -1;
                p.Row[i] = new BoardRow(StatSide(s, mineHome), DeskFields[i + 1], StatSide(s, !mineHome), null, null, share, false);
            }
        }
    }
}
