using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Security.Cryptography;
using System.Text.Json;

namespace SeasonReview
{
    // Inputs are selectors only. Recreate the article's revision from published fields.
    // No date-only lookup, no match-centre cache, no names or headlines in the request.
    internal sealed class Toon4Source
    {
        internal string Id, Token, Scope, Article, Binding, Prompt, Summary;
        internal string[] Bans, Names;

        internal static string Hash(object value) =>
            Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(value)));

        private static void Require(bool ok)
        {
            if (!ok) throw new ArgumentException("기사의 확정 기록을 확인할 수 없어요.");
        }

        private static void Shape(JsonElement value, params string[] keys)
        {
            Require(value.ValueKind == JsonValueKind.Object);
            var expected = new HashSet<string>(keys, StringComparer.Ordinal);
            foreach (var item in value.EnumerateObject()) Require(expected.Remove(item.Name));
            Require(expected.Count == 0);
        }

        private static string Str(JsonElement item, string key)
            => item.ValueKind == JsonValueKind.Object && item.TryGetProperty(key, out var x) && x.ValueKind == JsonValueKind.String
                ? x.GetString() : "";
        private static string Required(JsonElement item, string key, int limit = 200)
        {
            var value = Str(item, key);
            Require(!string.IsNullOrWhiteSpace(value) && value.Length <= limit && !value.Any(char.IsControl));
            return value;
        }
        private static int Number(JsonElement item, string key) => item.GetProperty(key).GetInt32();
        private static string Dec(int n) => n.ToString(CultureInfo.InvariantCulture);
        internal static bool IsId(string value) => value?.Length == 64 && value.All(Uri.IsHexDigit);

        // Mirror the reader's FNV-1a over UTF-16 code units for display identity only.
        // Authorization binds the entire canonical source and prompt via SHA-256.
        internal static string Revision(IEnumerable<string> parts)
        {
            uint h = 2166136261u;
            foreach (char c in string.Join("\u001f", parts)) h = unchecked((h ^ c) * 16777619u);
            return h.ToString("x8", CultureInfo.InvariantCulture);
        }
        internal static string Owner(JsonElement snap) =>
            Hash(new[] { Required(snap, "career", 512), Required(snap, "club"), Str(snap, "manager") });

        internal static Toon4Source Verify(string body, bool confirm, JsonElement snap)
        {
            using var request = JsonDocument.Parse(body, new JsonDocumentOptions { MaxDepth = 5 });
            var q = request.RootElement;
            if (confirm) Shape(q, "source", "bans", "enabled", "storage", "id", "token");
            else Shape(q, "source", "bans", "enabled", "storage");
            Require(q.GetProperty("enabled").GetBoolean() && q.GetProperty("storage").GetBoolean());
            Require(snap.GetProperty("ai").GetProperty("edition").GetBoolean());
            var source = q.GetProperty("source");
            Shape(source, "career", "club", "season", "outlet", "article", "revision", "game");
            var data = new Toon4Source { Scope = Owner(snap) };
            if (confirm)
            {
                data.Id = Str(q, "id");
                data.Token = Str(q, "token");
                Require(IsId(data.Id) && IsId(data.Token));
            }
            var bans = q.GetProperty("bans");
            Require(bans.ValueKind == JsonValueKind.Array && bans.GetArrayLength() < Toon4Contract.Endings.Length);
            data.Bans = bans.EnumerateArray().Select(x => x.GetString()).ToArray();
            var career = Required(snap, "career", 512);
            var club = Required(snap, "club");
            var season = Required(snap, "season");
            Require(career == Str(source, "career") && club == Str(source, "club") && season == Str(source, "season"));
            var outlet = Required(source, "outlet", 16);
            var article = Required(source, "article", 16);
            var game = source.GetProperty("game");
            bool review = game.ValueKind == JsonValueKind.Null;
            int dash = article.IndexOf('-');
            Require(dash > 0);
            int page = int.Parse(article.Substring(dash + 1), NumberStyles.None, CultureInfo.InvariantCulture);
            Require(page >= 0 && page <= (review ? 99 : 5) && article == (review ? "season-" : "paper-") + Dec(page));
            var parts = new List<string> { "toon4-v1", career, club, season, outlet, article };
            var names = new List<string> { club, Str(snap, "manager") };
            string topic, outcome;
            if (review)
            {
                var st = snap.GetProperty("status");
                Require(outlet == "daily" && snap.GetProperty("seasonComplete").GetBoolean() && Number(st, "played") > 0
                    && Number(st, "played") == Number(st, "won") + Number(st, "drawn") + Number(st, "lost"));
                parts.Add("end");
                foreach (var field in new[] { "played", "won", "drawn", "lost", "points" }) parts.Add(Dec(Number(st, field)));
                topic = "season";
                outcome = "none";
                data.Summary = "시즌 종료 · 결산 기사";
            }
            else
            {
                Shape(game, "date", "opp", "comp", "home", "gf", "ga");
                string date = Required(game, "date", 10), opp = Required(game, "opp"), comp = Str(game, "comp");
                bool home = game.GetProperty("home").GetBoolean();
                int gf = Number(game, "gf"), ga = Number(game, "ga");
                Require(game.GetProperty("comp").ValueKind == JsonValueKind.String && comp.Length <= 200
                    && !comp.Any(char.IsControl) && gf is >= 0 and <= 99 && ga is >= 0 and <= 99
                    && DateTime.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _)
                    && DateTime.TryParseExact(Required(snap, "gameDate", 10), "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _)
                    && string.CompareOrdinal(date, Str(snap, "gameDate")) <= 0);
                // The full competitive calendar is the canonical source for past as well as recent issues.
                // Ambiguous replays with the very same identity are never matched by score alone.
                var fx = snap.GetProperty("fixtures").EnumerateArray()
                    .Where(g => Str(g, "d") == date && Str(g, "o") == opp && Str(g, "c") == comp
                        && g.GetProperty("h").GetBoolean() == home).Take(2).ToArray();
                Require(fx.Length == 1 && Number(fx[0], "gf") == gf && Number(fx[0], "ga") == ga
                    && Str(fx[0], "r") == (gf > ga ? "W" : gf < ga ? "L" : "D"));
                // Only current published articles can start a charge. Frozen clippings can replay locally.
                var printed = snap.GetProperty("recent").EnumerateArray()
                    .Where(g => Str(g, "date") == date && Str(g, "opp") == opp && Str(g, "comp") == comp
                        && g.GetProperty("home").GetBoolean() == home).Take(2).ToArray();
                Require(printed.Length == 1 && Number(printed[0], "gf") == gf && Number(printed[0], "ga") == ga
                    && Str(printed[0], "res") == Str(fx[0], "r"));
                parts.AddRange(new[] { date, opp, comp, home ? "H" : "A", Dec(gf), Dec(ga) });
                names.Add(opp);
                outcome = gf > ga ? "win" : gf < ga ? "loss" : "draw";
                topic = (outlet, page) switch
                {
                    ("daily", 2) or ("locker", 1) => "office",
                    ("terrace", _) or ("board", _) => "fans",
                    ("pitch", _) => "tactics",
                    _ => "match"
                };
                data.Summary = gf > ga ? "경기 기록 · 우리 팀 승" : gf < ga ? "경기 기록 · 우리 팀 패" : "경기 기록 · 무승부";
            }
            Require(Revision(parts) == Str(source, "revision"));
            if (snap.TryGetProperty("squad", out var squad) && squad.ValueKind == JsonValueKind.Array)
                foreach (var player in squad.EnumerateArray()) names.Add(Str(player, "name"));
            data.Names = names.ToArray(); // local rejection dictionary only
            data.Article = Hash(parts);
            data.Prompt = Toon4Contract.Prompt(outlet, topic, outcome, data.Bans, page);
            data.Binding = Hash(new { data.Scope, data.Article, data.Bans, data.Prompt });
            return data;
        }
    }
}
