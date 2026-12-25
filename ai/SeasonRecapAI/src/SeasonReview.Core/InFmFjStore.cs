using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace SeasonReview
{
    // Missing numbers are unknown. A recorded zero (including zero xG) is meaningful.
    internal sealed class FjData
    {
        public string Mid { get; init; }
        public int T { get; init; } = -1;
        public int? GoalNo { get; init; } // our score, including the goal (also on the early envelope)
        public long? Review { get; init; } // changes on a VAR rollback, even if player, minute and score repeat
        public string Who { get; init; }
        public string Ast { get; set; }
        public IReadOnlyList<string> Tags { get; init; }
        public League Lg { get; init; }
        public Season Sea { get; init; }
        public Career Car { get; init; }
        public string Race { get; init; }
        public Assist AstLine { get; init; }
        public string Ms { get; init; }
        public Today Tdy { get; init; }

        // scorer2: decode the six optional fields independently. A bad extra must not
        // discard an otherwise valid goal, and a real zero is not a missing value.
        [JsonIgnore] public int[] Form { get; private set; }
        [JsonIgnore] public string Kind { get; private set; }
        [JsonIgnore] public int? VsOpp { get; private set; }
        [JsonIgnore] public int? Streak { get; private set; }
        [JsonIgnore] public string NextMs { get; private set; }
        [JsonIgnore] public string FaceKey { get; private set; }

        // The v1/v2 card is optional. Keep the original JSON only for the three retained goals.
        [JsonIgnore] public FjCard Card { get; private set; }
        [JsonIgnore] internal string RawCard { get; private set; }

        // scorer-fm-v1: the card as the web draws it, in figures and words (labModel in mod-fjcard.js). Only carried here; BoardArt.Scorer reads it.
        [JsonIgnore] internal string Story { get; set; }

        // A late goals board and late graph history can arrive independently. Keep published
        // objects immutable and RawCard as received, for diagnostics of the underlying frame.
        internal FjData WithRank(FjCard source)
        {
            var copy = (FjData)MemberwiseClone();
            copy.Card = Card with { Rank = source.Rank, Score = string.IsNullOrWhiteSpace(Card.Score.Comp) ? source.Score : Card.Score };
            return copy;
        }

        internal FjData With(FjCard card, string assist, string story) { var copy = (FjData)MemberwiseClone(); copy.Card = card; copy.Ast = assist; copy.Story = story; return copy; }
        internal FjData WithStory(string story) { var copy = (FjData)MemberwiseClone(); copy.Story = story; return copy; }

        // Keep the new identity, receipt and today's column. A partial refresh
        // may still lack some of the already verified past appearances.
        internal FjData WithHistory(FjCard older, bool keepGraphs = true)
        {
            if (Card.Wm != older.Wm) return this;
            var easy = Card.Easy;
            if (older.Easy?.Matches is { } past && easy != null && past.Length > easy.Matches.Length &&
                past[^1].G == easy.Matches[^1].G)
            {
                var matches = (FjEasyMatch[])past.Clone();
                matches[^1] = easy.Matches[^1];
                easy = easy with { Matches = matches };
            }
            var graphs = Card.Graphs;
            if (keepGraphs && older.Graphs != null && graphs != null && older.Graphs.Goals == graphs.Goals)
                graphs = older.Graphs;
            if (ReferenceEquals(easy, Card.Easy) && ReferenceEquals(graphs, Card.Graphs)) return this;
            var copy = (FjData)MemberwiseClone();
            copy.Card = Card with { Graphs = graphs, Easy = easy };
            return copy;
        }

        // HTTP path: only the existing JSON envelope and managed data. Never look up a
        // player or match here. A malformed optional receipt must not drop a valid card.
        private static FjCard ReadMoment(FjCard card, JsonElement item, JsonSerializerOptions json)
        {
            if (card.V != 2 || !item.TryGetProperty("momentAt", out var at) ||
                at.ValueKind != JsonValueKind.Number || !at.TryGetInt64(out long stamp) ||
                stamp <= 0 || !item.TryGetProperty("moment", out var body)) return card;
            if (body.ValueKind == JsonValueKind.Null) return card with { MomentAt = stamp };
            if (body.ValueKind != JsonValueKind.Object) return card;
            static bool Plain(string s, int max)
            {
                if (s == null) return true;
                if (s.Length > max) return false;
                foreach (char c in s) if (char.IsControl(c) || c is '<' or '>') return false;
                return true;
            }
            try
            {
                var m = body.Deserialize<FjMoment>(json);
                int us = card.Score.Side == "h" ? card.Score.Hs : card.Score.As;
                if (m == null || m.G < 1 || m.G > us || m.A < 1 || m.A > us ||
                    string.IsNullOrWhiteSpace(m.Label) || m.Word == null ||
                    !Plain(m.Label, 48) || !Plain(m.Word, 48) || !Plain(m.Detail, 192) ||
                    !Plain(m.Side, 128) || !Plain(m.AssistTag, 48) || !Plain(m.Who, 128) ||
                    !Plain(m.Number, 5) || !Plain(m.Minute, 14) ||
                    ((m.AssistLead || !string.IsNullOrEmpty(m.AssistTag)) &&
                     (string.IsNullOrWhiteSpace(card.Ast?.Name) || m.A == null))) return card;
                return card with { MomentAt = stamp, Moment = m with {
                    Detail = m.Detail ?? "", Side = m.Side ?? "", AssistTag = m.AssistTag ?? "",
                    Who = m.Who ?? "", Number = m.Number ?? "", Minute = m.Minute ?? ""
                } };
            }
            catch (JsonException) { return card; }
            catch (InvalidOperationException) { return card; }
        }

        // This optional presentation is bounded by the same 16 KiB envelope.
        // Invalid text or a shifted final column discards only the projection.
        private static FjEasy ReadEasy(FjCard card, JsonElement item, JsonSerializerOptions json)
        {
            if (card.V != 2 || !item.TryGetProperty("easy", out var body) ||
                body.ValueKind != JsonValueKind.Object) return null;
            static bool Text(string s, int max)
            {
                if (s == null || s.Length > max) return false;
                foreach (char c in s) if (char.IsControl(c) || c is '<' or '>' or '?' or '？') return false;
                return true;
            }
            try
            {
                var e = body.Deserialize<FjEasy>(json);
                if (e == null || !Text(e.Name, 128) || string.IsNullOrWhiteSpace(e.Name) ||
                    !Text(e.Number, 3) || (e.Number.Length > 0 && (e.Number[0] == '0' ||
                        !int.TryParse(e.Number, NumberStyles.None, CultureInfo.InvariantCulture, out _))) ||
                    !Text(e.How, 192) || !Text(e.Ribbon, 192) || !Text(e.Record, 128) ||
                    e.Tags == null || e.Tags.Length > 2 || Array.Exists(e.Tags, tag => !Text(tag, 48)) ||
                    e.Tiles?.Length != 3 || Array.Exists(e.Tiles, t => t == null || !Text(t.Label, 32) ||
                        !Text(t.Value, 48) || !Text(t.Sub ?? "", 160) || t.Top != null) ||
                    e.Matches == null || e.Matches.Length is < 1 or > 5 ||
                    Array.Exists(e.Matches, m => m == null || m.G is < 0 or > 200 ||
                        m.Sh is < 0 or > 200 || m.Sh < m.G || m.Xg is < 0 or > 200 || m.R is <= 0 or > 10) ||
                    (e.Race is { } r && (!Text(r.Left, 64) || !Text(r.Right, 180) || r.Pct is < 0 or > 1))) return null;
                int? goals = e.Matches[^1].G;
                int us = card.Score.Side == "h" ? card.Score.Hs : card.Score.As;
                if (goals == null || goals <= 0 || goals > us ||
                    (card.Form?.Length > 0 && card.Form[^1] != goals) ||
                    (card.Graphs?.Goals is int g && g != goals) ||
                    (e.Ribbon.Length > 0 && (goals < 2 || card.Moment?.G != goals)) ||
                    (e.How.Contains("도움 ") && string.IsNullOrWhiteSpace(card.Ast?.Name))) return null;
                return e;
            }
            catch (JsonException) { return null; }
            catch (InvalidOperationException) { return null; }
        }

        private void ReadCard(JsonElement root, JsonSerializerOptions json)
        {
            if (!root.TryGetProperty("card", out var item) || item.ValueKind == JsonValueKind.Null) return;
            string reason = "invalid";
            try
            {
                if (item.ValueKind != JsonValueKind.Object) throw new JsonException();
                string raw = item.GetRawText();
                if (raw.Length > 16 * 1024 || Encoding.UTF8.GetByteCount(raw) > 16 * 1024)
                    reason = "over 16 KiB";
                else
                {
                    var card = item.Deserialize<FjCard>(json);
                    if (Valid(card))
                    {
                        RawCard = raw;
                        Card = ReadMoment(card, item, json);
                        if (ReadEasy(Card, item, json) is { } easy) Card = Card with { Easy = easy };
                        return;
                    }
                }
            }
            catch (Exception) { } // A bad extension must never discard the surrounding fj envelope.
            InFmFjStore.QueueTrace($"[fjfeed] card dropped ({reason})");
        }

        private static bool Valid(FjCard c)
        {
            static bool Rows(List<FjRankRow> rows, int n) =>
                rows == null || (rows.Count <= n && rows.TrueForAll(r => r != null && r.V >= 0 && r.Up >= 0));
            static bool Runs(List<FjSeg> runs) => runs != null && runs.TrueForAll(x => x?.T != null);
            if (c == null || c.V is not (1 or 2) || c.Score == null || c.Score.Side is not ("h" or "a") ||
                c.Score.Hs < 0 || c.Score.As < 0 || string.IsNullOrWhiteSpace(c.Score.Home) ||
                string.IsNullOrWhiteSpace(c.Score.Away) || string.IsNullOrWhiteSpace(c.Who?.Last) ||
                c.Tiles == null || c.Tiles.Count is < 1 or > 3 ||
                c.Tiles.Exists(t => t?.Label == null || t.Value == null) ||
                c.Tags?.Exists(t => t?.T == null) == true) return false;
            if (c.Race != null && (c.Race.Rows == null || c.Race.Rows.Count > 5 ||
                c.Race.Rows.Exists(r => r == null || r.V < 0 || r.Pct is < 0 or > 1))) return false;
            if ((c.Ast != null && !Runs(c.Ast.Line)) || c.Foot?.Ms?.Pct is < 0 or > 1 ||
                c.Foot?.Today?.TrueForAll(Runs) == false) return false;
            if (c.V == 2)
            {
                bool fact = c.Polish?.Fact != null;
                if ((fact && c.Graphs != null) || !ValidPolish(c.Polish) ||
                    c.H != 216 + (c.Ast == null ? 0 : 32) + (fact ? 56 : c.Graphs == null ? 0 : 100) ||
                    c.Form?.Length > 5 || (c.Form != null && Array.Exists(c.Form, g => g < 0)) ||
                    !ValidGraphs(c.Graphs)) return false;
                return c.Rank == null || (c.Rank.N == 4 && Rows(c.Rank.G, 4) && Rows(c.Rank.A, 2) &&
                    ValidCup(c.Rank));
            }
            if (c.Form != null || c.Graphs != null || c.Polish != null ||
                c.H != 210 + (c.Ast == null ? 0 : 44) + (c.Foot == null ? 0 : 40)) return false;
            return c.Rank == null || (c.Rank.N is 3 or 5 &&
                Rows(c.Rank.G, c.Rank.N) && Rows(c.Rank.A, c.Rank.N));
        }

        private static bool ValidCup(FjRank rank)
        {
            static bool Plain(string text, int max)
            {
                if (string.IsNullOrWhiteSpace(text) || text.Length > max) return false;
                foreach (char ch in text) if (char.IsControl(ch) || ch is '<' or '>') return false;
                return true;
            }
            if (rank.Competition != null && !Plain(rank.Competition, 128)) return false;
            return rank.Facts == null || (rank.Cup && rank.Facts.Count <= 3 &&
                rank.Facts.TrueForAll(f => f != null && Plain(f.Label, 30) && Plain(f.Value, 30)));
        }

        // The web producer selects the layout. Only accept plain single-line text and
        // optional metric strings, without manufacturing zeroes for unknown values.
        private static bool ValidPolish(FjPolish p)
        {
            if (p == null) return true; // Existing R7 messages do not carry this block.
            static bool Text(string s)
            {
                if (s == null) return true;
                if (s.Length > 320) return false;
                foreach (char ch in s) if (char.IsControl(ch) || ch is '<' or '>') return false;
                return true;
            }
            static bool Count(string s, int max) => string.IsNullOrEmpty(s) ||
                (s.Length <= 10 && Text(s) &&
                 int.TryParse(s, NumberStyles.None, CultureInfo.InvariantCulture, out var n) && n <= max);
            if (!Text(p.Title) || !Text(p.Detail) || !Text(p.FormLead) ||
                !Text(p.FormGold) || !Text(p.FormTail)) return false;
            var f = p.Fact;
            if (f == null) return true;
            return !string.IsNullOrWhiteSpace(f.Title) && Text(f.Title) && Text(f.Sub) && Text(f.Label) &&
                Count(f.Value, int.MaxValue) && Count(f.Shots, 200) &&
                (string.IsNullOrEmpty(f.Xg) || (f.Xg.Length <= 10 && Text(f.Xg) &&
                 decimal.TryParse(f.Xg, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture,
                    out var xg) && xg is >= 0 and <= 200));
        }

        // Keep malformed lengths and values out of the main-thread rasterizer.
        private static bool ValidGraphs(FjGraphs x)
        {
            if (x == null) return true;
            static bool Line(int[] values)
            {
                if (values.Length is < 1 or > 256) return false;
                int prev = 0;
                foreach (var v in values)
                {
                    if (v < prev || v > 65535) return false;
                    prev = v;
                }
                return true;
            }
            static bool Xg(double v) => double.IsFinite(v) && v >= 0 && v <= 200;
            if (x.Season != null && !Line(x.Season)) return false;
            if (x.Leader != null && (x.Leader.Length != x.Season?.Length ||
                !Line(x.Leader) || string.IsNullOrWhiteSpace(x.LeaderName))) return false;
            if (x.Games != null && (x.Games.Count is < 1 or > 5 ||
                x.Games.Exists(p => p == null || string.IsNullOrWhiteSpace(p.Opp) ||
                    p.G is < 0 or > 200 || !Xg(p.Xg)))) return false;
            if (x.Ratings != null && (x.Ratings.Length > 5 ||
                Array.Exists(x.Ratings, r => !double.IsFinite(r) || r <= 0 || r > 10))) return false;
            if (x.Rate is double rate && (!double.IsFinite(rate) || rate <= 0 || rate > 10)) return false;
            if (x.Shots is < 0 or > 200 || x.Goals is < 0 or > 200 || x.Goals > x.Shots ||
                x.OnTarget is < 0 or > 200 || x.OnTarget > x.Shots || x.Touches is < 0 or > 999 ||
                (x.Xg.HasValue && !Xg(x.Xg.Value))) return false;
            return x.Season != null || x.Games != null || x.HasRatings || x.HasFacts;
        }

        internal static FjData Parse(JsonElement root, JsonSerializerOptions json)
        {
            if (root.ValueKind != JsonValueKind.Object) return null;
            var d = root.Deserialize<FjData>(json);
            if (d == null) return null;

            // The existing HTTP envelope reserves kind="fj". A stand-alone scorer
            // object can use kind directly. Never show the routing tag as a goal type.
            string kind = Text(root.TryGetProperty("goalKind", out _) ? "goalKind" : "kind", 8);
            d.Kind = kind is "헤더" or "PK" or "프리킥" or "중거리" or "왼발" or "오른발" or "리바운드" ? kind : null;
            d.Form = Goals();
            d.VsOpp = Count("vsOpp", 0);
            d.Streak = Count("streak", 2);
            d.NextMs = Text("nextMs", 16);
            d.FaceKey = Text("faceKey", 128);
            d.ReadCard(root, json);
            if (root.TryGetProperty("story", out var story) && story.ValueKind == JsonValueKind.Object)
            {
                string text = story.GetRawText();
                if (text.Length <= 4096) d.Story = text; else InFmFjStore.QueueTrace("[fjfeed] story dropped (over 4 KiB)");
            }
            return d;

            int? Count(string name, int min) =>
                root.TryGetProperty(name, out var n) && n.ValueKind == JsonValueKind.Number &&
                n.TryGetInt32(out int v) && v >= min ? v : null;

            string Text(string name, int max)
            {
                if (!root.TryGetProperty(name, out var item) || item.ValueKind != JsonValueKind.String) return null;
                string s;
                try { s = item.GetString(); }
                catch (InvalidOperationException) { return null; } // unpaired escaped surrogate
                if (string.IsNullOrWhiteSpace(s)) return null;
                foreach (char c in s) if (char.IsControl(c) || c == '<' || c == '>') return null;
                s = s.Trim();
                return s.Length <= max ? s : null;
            }

            int[] Goals()
            {
                if (!root.TryGetProperty("form", out var a) || a.ValueKind != JsonValueKind.Array ||
                    a.GetArrayLength() is < 1 or > 5) return null;
                var v = new int[a.GetArrayLength()];
                int i = 0;
                foreach (var g in a.EnumerateArray())
                {
                    // Dropping a single invalid entry would shift every later match.
                    if (g.ValueKind != JsonValueKind.Number || !g.TryGetInt32(out int n) || n < 0) return null;
                    v[i++] = n;
                }
                return v;
            }
        }

        internal sealed class League
        {
            public int? N { get; init; }
            public int? Rk { get; init; }
            public bool? Tie { get; init; }
        }
        internal sealed class Season
        {
            public int? G { get; init; }
            public int? Apps { get; init; }
        }
        internal sealed class Career
        {
            public int? G { get; init; }
            public int? Rk { get; init; }
        }
        internal sealed class Assist
        {
            public int? Tdy { get; init; }
            public int? Lg { get; init; }
            public int? Rk { get; init; }
        }
        internal sealed class Today
        {
            public int? G { get; init; }
            public double? Xg { get; init; }
            public int? Sh { get; init; }
            public double? R { get; init; }
        }
    }

    /// <summary>Separate from the ordinary v1 push mailbox. The HTTP thread only sees JSON and managed data.</summary>
    internal static class InFmFjStore
    {
        private static readonly object Gate = new();
        private static readonly JsonSerializerOptions Json = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };
        private static readonly List<(DateTime At, FjData Data)> Recent = new(3);
        private static readonly TimeSpan Life = TimeSpan.FromMinutes(25);
        private static bool _enabled;
        private static string _fixture, _goalFixture;

        // A re-award may have exactly the same minute, scorer and score. Keep
        // revoked review numbers separate from the three normal enrichment slots.
        private static readonly List<(int After, int Through, long? Review, string Who, int T)> RevokedReviews = new();
        private static string _revokedFixture;

        internal static void BeginGoalSession()
        {
            lock (Gate)
            {
                Recent.Clear();
                RevokedReviews.Clear();
                _revokedFixture = null;
            }
        }

        private static int Ordinal(FjData d) => d.GoalNo ?? (d.Card?.Score is { } s
            ? s.Side == "h" ? s.Hs : s.Side == "a" ? s.As : -1 : -1);

        internal static void RevokeGoals(string mid, int ours, int previous)
        {
            lock (Gate)
            {
                _revokedFixture = mid;
                bool identified = false;
                for (int i = Recent.Count - 1; i >= 0; --i)
                {
                    var d = Recent[i].Data;
                    int no = Ordinal(d);
                    if (d.Mid != mid || (no >= 0 && (no <= ours || no > previous))) continue;
                    if (d.Review is long rev)
                    {
                        RevokedReviews.Add((ours, previous, rev, null, -1));
                        identified = true;
                    }
                    else RevokedReviews.Add((ours, previous, null, d.Who, d.T));
                    Recent.RemoveAt(i);
                }
                // revoke-who-v1 (jacob 6.0.34 LEY 3-1 CAM 53′: after a 3→2→3 flap the re-scored goal by ANOTHER player never got its web card,
                //   because a revoke with no review number blocked every later feed for that goal number for the rest of the match).
                //   Without a generation, block only a retransmission of what was revoked (same player and minute). A different
                //   player or minute is a new event; the verdict still requires the official/FM scorer to agree before it is used.
                if (!identified) RevokedReviews.Add((ours, previous, null, "", -1));
            }
        }

        // Set immediately before SetState. Some versions gate the shared feed on "scorer" alone.
        internal static void SetGoalFixture(string fixture)
        {
            lock (Gate) _goalFixture = fixture;
        }

        // HTTP producers enqueue plain text only. Drain once per main-thread configuration tick.
        private static readonly Queue<string> PendingTrace = new(8);
        internal static void QueueTrace(string line)
        {
            lock (Gate) if (PendingTrace.Count < 8) PendingTrace.Enqueue(line);
        }

        // Called from SetState on the main thread. Keep the HTTP path independent of match/UI APIs.
        internal static void Configure(bool enabled, string fixture)
        {
            string[] lines = null;
            lock (Gate)
            {
                if (PendingTrace.Count != 0) { lines = PendingTrace.ToArray(); PendingTrace.Clear(); }
                if (!enabled && _goalFixture != null) { enabled = true; fixture = _goalFixture; }
                _enabled = enabled;
                _fixture = fixture;
                if (!enabled || (fixture != null && Recent.Count > 0 && Recent[0].Data.Mid != fixture)) Recent.Clear();
                else Expire(DateTime.UtcNow);
            }
            if (lines != null)
                foreach (var line in lines)
                    try { LiveHub.Trace?.Invoke(line); } catch (Exception) { } // Optional diagnostics, outside the lock.
        }

        private static void Expire(DateTime now)
        {
            while (Recent.Count > 0 && now - Recent[0].At >= Life) Recent.RemoveAt(0);
        }

        private static FjData EnrichGoal(FjData old, FjData next)
        {
            var a = old.Card; var b = next.Card;
            bool richer = Enrich(a, b);
            if (a?.V != 2 || b?.V != 2) return richer ? next : old;
            var prev = a.Rank; var incoming = b.Rank;
            // Consume already matched fixture, score, player, minute and VAR review.
            // A board, a confirmed assist or its withdrawal may arrive without new
            // graphs. Only the player's existing card changes, never its receipt time.
            if (a.Moment != null || b.Moment != null || a.Easy != null || b.Easy != null)
            {
                if (a.MomentAt > b.MomentAt) return old;
                if (b.MomentAt > a.MomentAt && (a.Moment != b.Moment || a.Ast?.Name != b.Ast?.Name ||
                    (b.Easy != null && a.Easy?.How != b.Easy.How)))
                {
                    string comp = FjRank.CompetitionKey(a.Score.Comp);
                    if (comp.Length > 0 && comp != FjRank.CompetitionKey(b.Score.Comp)) return old;
                    return next.WithHistory(a, keepGraphs: !richer);
                }
                // The same receipt can gain a board or complete appearance data
                // even if the legacy plots have exactly the same sample count.
                if (b.Easy != null && (a.Easy == null || a.Wm == b.Wm && AddedFacts(a.Easy, b.Easy)) &&
                    FjRank.CompetitionKey(a.Score.Comp) == FjRank.CompetitionKey(b.Score.Comp))
                    return next.WithHistory(a, keepGraphs: !richer);
            }
            if (prev?.IsCup(a.Score.Comp) != true && incoming?.IsCup(b.Score.Comp) != true)
                return richer ? next.WithHistory(a, keepGraphs: false) : old;
            // Never replace a scoped result with a different competition, even when the
            // second packet has more graphs. Missing rank on a full card means disabled.
            string key = FjRank.CompetitionKey(a.Score.Comp);
            if (key.Length > 0 && key != FjRank.CompetitionKey(b.Score.Comp)) return old;
            if (prev == null || incoming == null) return richer ? next : old;
            static int Quality(FjRank rank, string comp) => rank.HasCupBoard(comp) ? 10 :
                rank.MatchesCompetition(comp) ? rank.Facts?.Count ?? 0 : 0;
            int quality = Quality(incoming, b.Score.Comp) - Quality(prev, a.Score.Comp);
            if (richer) return quality < 0 ? next.WithRank(a) : next;
            if (quality <= 0) return old;
            return old.WithRank(b);
        }

        private static bool AddedFacts(FjEasy old, FjEasy next)
        {
            if (old.Race == null && next.Race != null) return true;
            if (old.Matches.Length != next.Matches.Length) return next.Matches.Length > old.Matches.Length;
            // rate-refill-v1: today's rating follows the goal by some seconds
            bool added = next.Matches[^1].R is double r && old.Matches[^1].R is double was && r != was;
            for (int i = 0; i < old.Matches.Length; ++i)
            {
                static int Fields(FjEasyMatch m) => (m.G.HasValue ? 1 : 0) | (m.Sh.HasValue ? 2 : 0) |
                    (m.Xg.HasValue ? 4 : 0) | (m.R.HasValue ? 8 : 0);
                int a = Fields(old.Matches[i]), b = Fields(next.Matches[i]);
                if ((a & b) != a) return false;
                added |= a != b;
            }
            return added;
        }

        // A valid first card can be only a placeholder while the performance history loads.
        // Promote richer data for that goal without accepting an older reply that removes graphs.
        private static bool Enrich(FjCard old, FjCard next)
        {
            if (next == null) return false;
            if (old == null || next.V != old.V) return old == null || next.V > old.V;
            var a = old.Graphs;
            var b = next.Graphs;
            if (a == null || (!a.HasHistory && !a.HasFacts))
                return b?.HasHistory == true || b?.HasFacts == true ||
                    (old.Polish?.Fact == null && next.Polish?.Fact != null);
            if (b == null) return false;
            int ds = (b.Season?.Length ?? 0) - (a.Season?.Length ?? 0);
            int dg = (b.Games?.Count ?? 0) - (a.Games?.Count ?? 0);
            int dr = (b.HasRatings ? b.Ratings.Length : 0) - (a.HasRatings ? a.Ratings.Length : 0);
            if (ds < 0 || dg < 0 || dr < 0 || (!a.Partial && b.Partial && a.Season != null)) return false;
            if (ds > 0 || dg > 0 || dr > 0 || (a.Partial && !b.Partial)) return true;
            // A fact can arrive without xG history. Never trade one observed chip for another.
            static int Mask(FjGraphs g) => (g.Leader != null ? 1 : 0) | (g.Shots.HasValue ? 2 : 0) |
                (g.Xg.HasValue ? 4 : 0) | (g.OnTarget.HasValue ? 8 : 0) | (g.Touches.HasValue ? 16 : 0);
            int was = Mask(a), now = Mask(b);
            // shot-refill-v1: the goal-tick card had FM's xG still at 0.00 for a scored goal; the web resends once FM catches up.
            if (was == now && a.Goals > 0 && a.Xg < 0.005 && b.Xg >= 0.005 && b.Goals == a.Goals) return true;
            return was != now && (now & was) == was;
        }

        // Return true even for an invalid fj envelope so it never replaces an unrelated notification.
        internal static bool Consume(string body) => Consume(body, null);

        internal static bool Consume(string body, JsonDocument borrowed)
        {
            if (body == null || !body.Contains("\"fj\"", StringComparison.Ordinal)) return false;
            FjData d;
            try
            {
                using var owned = borrowed == null ? JsonDocument.Parse(body) : null;
                var root = (borrowed ?? owned).RootElement;
                if (root.ValueKind != JsonValueKind.Object || !root.TryGetProperty("kind", out var kind) ||
                    kind.ValueKind != JsonValueKind.String || kind.GetString() != "fj") return false;
                d = FjData.Parse(root, Json);
            }
            catch (JsonException) { return true; }
            catch (InvalidOperationException) { return true; }
            if (d == null || string.IsNullOrWhiteSpace(d.Mid) || d.Mid.Length > 512 ||
                string.IsNullOrWhiteSpace(d.Who) || d.Who.Length > 128 || d.T < 0 || d.T > 180) return true;
            foreach (char ch in d.Who) if (char.IsControl(ch)) return true;
            lock (Gate)
            {
                if (!_enabled || (_fixture != null && _fixture != d.Mid)) return true;
                if (d.Mid == _revokedFixture)
                {
                    int no = Ordinal(d);
                    foreach (var cut in RevokedReviews)
                        if ((no < 0 || (no > cut.After && no <= cut.Through)) &&
                            (cut.Who == null ? !d.Review.HasValue || d.Review == cut.Review
                                : cut.Who.Length == 0 ? false
                                : !d.Review.HasValue && d.T == cut.T && Equal(cut.Who, d.Who))) return true;
                }
                var now = DateTime.UtcNow;
                Expire(now);
                if (Recent.Count > 0 && Recent[0].Data.Mid != d.Mid) Recent.Clear();
                for (int i = 0; i < Recent.Count; i++)
                {
                    var e = Recent[i];
                    if (e.Data.T != d.T || e.Data.Review != d.Review || !Equal(e.Data.Who, d.Who)) continue;
                    // Same player and minute can still be two different goals.
                    if (e.Data.GoalNo is int prev && d.GoalNo is int next && prev != next) continue;
                    if (e.Data.Card?.Score is { } a && d.Card?.Score is { } b &&
                        (a.Hs != b.Hs || a.As != b.As || a.Side != b.Side)) continue;
                    // Slow web module: enrich the same slot atomically. Preserve its original
                    // timestamp/order so it cannot be borrowed by a newer goal or replayed.
                    var kept = EnrichGoal(e.Data, d);
                    Recent[i] = (e.At, d.Story == null || kept.Story == d.Story ? kept : kept.WithStory(d.Story));
                    return true;
                }
                if (Recent.Count == 3) Recent.RemoveAt(0);
                Recent.Add((now, d));
            }
            static string N(int? n) => n?.ToString() ?? "-";
            QueueTrace($"[fjfeed] got {d.Who} {d.T}′ lg {N(d.Lg?.N)}/{N(d.Lg?.Rk)} sea {N(d.Sea?.G)}");
            return true;
        }

        // goal-fj-v2 (Fable FIX-1): only an item that arrived after the goal was first seen, so a later goal never borrows the
        // previous scorer's item.
        internal static FjData LatestFor(string mid, DateTime sinceUtc)
        {
            lock (Gate) {
                Expire(DateTime.UtcNow);
                if (Recent.Count == 0) return null;
                var last = Recent[Recent.Count - 1];
                return last.Data.Mid == mid && last.At >= sinceUtc ? last.Data : null;
            }
        }

        internal static FjData LatestFor(string mid)
        {
            lock (Gate) {
                Expire(DateTime.UtcNow);
                if (Recent.Count == 0) return null;
                var data = Recent[Recent.Count - 1].Data;
                return data.Mid == mid ? data : null;
            }
        }

        private static bool Equal(ReadOnlySpan<char> a, ReadOnlySpan<char> b) =>
            a.Trim().Equals(b.Trim(), StringComparison.OrdinalIgnoreCase);
        private static ReadOnlySpan<char> Last(string s)
        {
            var name = s.AsSpan().Trim();
            return name.Slice(name.LastIndexOf(' ') + 1);
        }

        internal static bool TryGet(string who, int minute, out FjData d)
        {
            d = null;
            if (string.IsNullOrWhiteSpace(who) || minute < 0 || minute > 180) return false;
            var last = Last(who);
            lock (Gate)
            {
                Expire(DateTime.UtcNow);
                int best = int.MaxValue;
                // Prefer the full name, then the nearest minute, then the newest item.
                for (int i = Recent.Count - 1; i >= 0; i--)
                {
                    var candidate = Recent[i].Data;
                    int gap = Math.Abs(candidate.T - minute);
                    if (gap > 2 || !Equal(last, Last(candidate.Who))) continue;
                    int score = gap + (Equal(who, candidate.Who) ? 0 : 3);
                    if (score < best) { d = candidate; best = score; }
                }
                return d != null;
            }
        }
    }
}
