using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace SeasonReview
{
    /// <summary>
    /// v5.22 (jacob "토큰 사용량 조절/확인"): how much the person's AI was used by 야고비 (requests and tokens per day,
    /// per AI), a rough cost when they enter their own price, a writing mode (절약 / 보통 / 풍부) and limits per day
    /// and per month that stop new requests once reached. API answers give the real token counts; the signed-in
    /// tools (Claude Code, Codex, Gemini CLI) do not, so theirs are estimated from the text length and marked "약".
    /// Kept in the person's app-data folder only.
    /// </summary>
    internal static partial class AiUsage
    {
        internal sealed class Day { public int Req { get; set; } public long In { get; set; } public long Out { get; set; } public bool Est { get; set; } }
        internal sealed class Recent { public string At { get; set; } public string Ai { get; set; } public long In { get; set; } public long Out { get; set; } public bool Est { get; set; } }
        internal sealed class Data
        {
            public Dictionary<string, Day> Days { get; set; } = new();
            public Dictionary<string, Day> ByAi { get; set; } = new();
            public List<Recent> Last { get; set; } = new();
            public Dictionary<string, ToonEntry> Toon4 { get; set; } = new();
            public string Mode { get; set; } = "normal";
            public long DayLimit { get; set; }
            public long MonthLimit { get; set; }
            public double PriceIn { get; set; }
            public double PriceOut { get; set; }
            public string Currency { get; set; } = "$";
        }

        internal static string UsagePath = DefaultPath();
        internal static Func<DateTime> Now = () => DateTime.Now;

        private static string DefaultPath()
        {
            try { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Yagobi", "ai-usage.json"); }
            catch (Exception) { return null; }
        }

        private static readonly object Gate = new();

        internal static Data Load()
        {
            lock (Gate)
            {
                try
                {
                    if (UsagePath != null && File.Exists(UsagePath))
                        return JsonSerializer.Deserialize<Data>(File.ReadAllText(UsagePath, Encoding.UTF8)) ?? new Data();
                }
                catch (Exception) { }
                return new Data();
            }
        }

        private static void Store(Data d)
        {
            lock (Gate)
            {
                if (UsagePath == null) return;
                Directory.CreateDirectory(Path.GetDirectoryName(UsagePath));
                // The issue ledger and aggregate counters must be replaced as one unit.
                string next = UsagePath + "." + Guid.NewGuid().ToString("N") + ".tmp";
                try
                {
                    using (var file = new FileStream(next, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                    {
                        JsonSerializer.Serialize(file, d);
                        file.Flush(true);
                    }
                    File.Move(next, UsagePath, true);
                }
                finally { try { File.Delete(next); } catch (Exception) { } }
            }
        }

        private static string DayKey(DateTime t) => t.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

        /// <summary>A rough token count for text whose real count is unknown (Korean ≈ 1 token per 1.5 letters, English ≈ 4).</summary>
        internal static long Estimate(string text)
        {
            if (string.IsNullOrEmpty(text)) return 0;
            int hangul = text.Count(c => c >= '가' && c <= '힣');
            return (long)Math.Ceiling(hangul / 1.5 + (text.Length - hangul) / 4.0);
        }

        /// <summary>Notes one request. inTok/outTok &lt; 0 = unknown, estimated from the texts.</summary>
        public static void Record(string ai, long inTok, long outTok, string prompt, string answer)
        {
            try
            {
                bool est = inTok < 0 || outTok < 0;
                if (inTok < 0) inTok = Estimate(prompt);
                if (outTok < 0) outTok = Estimate(answer);
                lock (Gate)
                {
                    var d = Load();
                    Record(d, Now(), ai, inTok, outTok, est);
                    Store(d);
                }
            }
            catch (Exception) { /* counting never stops the writing */ }
        }

        private static void Record(Data d, DateTime now, string ai, long inTok, long outTok, bool est)
        {
            void Add(Dictionary<string, Day> map, string k) { if (!map.TryGetValue(k, out var x)) map[k] = x = new Day(); x.Req++; x.In += inTok; x.Out += outTok; x.Est |= est; }
            Add(d.Days, DayKey(now));
            Add(d.ByAi, string.IsNullOrWhiteSpace(ai) ? "AI" : ai);
            d.Last.Insert(0, new Recent { At = now.ToString("MM-dd HH:mm", CultureInfo.InvariantCulture), Ai = ai, In = inTok, Out = outTok, Est = est });
            if (d.Last.Count > 20) d.Last.RemoveRange(20, d.Last.Count - 20);
            foreach (var old in d.Days.Keys.Where(k => string.CompareOrdinal(k, DayKey(now.AddDays(-400))) < 0).ToList()) d.Days.Remove(old);
        }

        private static (int Req, long Tok, bool Est) Sum(Data d, Func<string, bool> which)
        {
            int r = 0; long t = 0; bool e = false;
            foreach (var kv in d.Days) if (which(kv.Key)) { r += kv.Value.Req; t += kv.Value.In + kv.Value.Out; e |= kv.Value.Est; }
            return (r, t, e);
        }

        /// <summary>Throws when a limit is reached (the request is not sent).</summary>
        public static void Check()
        {
            Data d;
            try { d = Load(); } catch (Exception) { return; }
            var now = Now(); string day = DayKey(now), month = day.Substring(0, 7);
            if (d.DayLimit > 0 && Committed(d, day) >= d.DayLimit)
                throw new InvalidOperationException("limit: 오늘 AI 사용 한도(" + Short(d.DayLimit) + " 토큰)에 닿아서 쓰지 않았어요. 위쪽 🤖 사용량에서 한도를 바꿀 수 있어요.");
            if (d.MonthLimit > 0 && Committed(d, month) >= d.MonthLimit)
                throw new InvalidOperationException("limit: 이번 달 AI 사용 한도(" + Short(d.MonthLimit) + " 토큰)에 닿아서 쓰지 않았어요. 위쪽 🤖 사용량에서 한도를 바꿀 수 있어요.");
        }

        /// <summary>The writing mode: "save" (짧게), "normal", "rich" (넉넉하게).</summary>
        public static string Mode() { try { var m = Load().Mode; return m is "save" or "rich" ? m : "normal"; } catch (Exception) { return "normal"; } }

        /// <summary>The line the mode adds to every request ("" for 보통).</summary>
        internal static string ModeLine() => Mode() switch
        {
            "save" => "\n[분량] AI 사용량을 아끼는 중이야. 요청한 항목은 모두 쓰되, 문장마다 짧고 굵게, 요청한 분량의 절반 정도로.\n",
            "rich" => "\n[분량] 분량을 넉넉히 써도 돼. 장면과 감정을 조금 더 살려서.\n",
            _ => "",
        };

        internal static string Short(long n) => n >= 1_000_000 ? (n / 1_000_000.0).ToString("0.##", CultureInfo.InvariantCulture) + "M" : n >= 1000 ? (n / 1000.0).ToString("0.#", CultureInfo.InvariantCulture) + "k" : n.ToString(CultureInfo.InvariantCulture);

        public static string Json()
        {
            var d = Load(); var now = Now(); string day = DayKey(now), month = day.Substring(0, 7);
            JsonObject Part((int Req, long Tok, bool Est) x, long inTok, long outTok) => new()
            {
                ["req"] = x.Req, ["tok"] = x.Tok, ["est"] = x.Est,
                ["cost"] = d.PriceIn > 0 || d.PriceOut > 0 ? Math.Round((inTok * d.PriceIn + outTok * d.PriceOut) / 1_000_000.0, 4) : null,
            };
            (long In, long Out) Io(Func<string, bool> w) { long i = 0, o = 0; foreach (var kv in d.Days) if (w(kv.Key)) { i += kv.Value.In; o += kv.Value.Out; } return (i, o); }
            var t = Io(k => k == day); var m = Io(k => k.StartsWith(month, StringComparison.Ordinal)); var a = Io(k => true);
            var days = new JsonArray();
            for (int i = 13; i >= 0; i--) { string k = DayKey(now.AddDays(-i)); d.Days.TryGetValue(k, out var x); days.Add(new JsonObject { ["day"] = k.Substring(5), ["tok"] = x == null ? 0 : x.In + x.Out }); }
            return new JsonObject
            {
                ["today"] = Part(Sum(d, k => k == day), t.In, t.Out),
                ["month"] = Part(Sum(d, k => k.StartsWith(month, StringComparison.Ordinal)), m.In, m.Out),
                ["all"] = Part(Sum(d, k => true), a.In, a.Out),
                ["days"] = days,
                ["toon4ReservedToday"] = Held(d, day), ["toon4ReservedMonth"] = Held(d, month),
                ["byAi"] = new JsonArray(d.ByAi.OrderByDescending(x => x.Value.In + x.Value.Out).Select(x => (JsonNode)new JsonObject { ["ai"] = x.Key, ["req"] = x.Value.Req, ["tok"] = x.Value.In + x.Value.Out, ["est"] = x.Value.Est }).ToArray()),
                ["last"] = new JsonArray(d.Last.Select(x => (JsonNode)new JsonObject { ["at"] = x.At, ["ai"] = x.Ai, ["tok"] = x.In + x.Out, ["est"] = x.Est }).ToArray()),
                ["mode"] = Mode(), ["dayLimit"] = d.DayLimit, ["monthLimit"] = d.MonthLimit,
                ["priceIn"] = d.PriceIn, ["priceOut"] = d.PriceOut, ["currency"] = d.Currency ?? "$",
            }.ToJsonString();
        }

        /// <summary>Saves {mode, dayLimit, monthLimit, priceIn, priceOut, currency, reset}.</summary>
        public static string Save(string body)
        {
            try
            {
                var j = JsonNode.Parse(string.IsNullOrWhiteSpace(body) ? "{}" : body);
                lock (Gate)
                {
                    var d = Load();
                    if (j?["mode"] is JsonValue mv && (string)mv is string mode && mode is "save" or "normal" or "rich") d.Mode = mode;
                    long L(string k, long was) { try { return j?[k] is JsonValue v ? Math.Max(0, Math.Min(1_000_000_000L, (long)(double)v)) : was; } catch (Exception) { return was; } }
                    double P(string k, double was) { try { return j?[k] is JsonValue v ? Math.Max(0, Math.Min(10000, (double)v)) : was; } catch (Exception) { return was; } }
                    d.DayLimit = L("dayLimit", d.DayLimit); d.MonthLimit = L("monthLimit", d.MonthLimit);
                    d.PriceIn = P("priceIn", d.PriceIn); d.PriceOut = P("priceOut", d.PriceOut);
                    if (j?["currency"] is JsonValue cv && (string)cv is string c && (c == "$" || c == "₩")) d.Currency = c;
                    if (j?["reset"] is JsonValue rv && (bool)rv) { d.Days.Clear(); d.ByAi.Clear(); d.Last.Clear(); }
                    Store(d);
                }
                return Json();
            }
            catch (Exception e) { return new JsonObject { ["error"] = "저장하지 못했어요: " + e.Message }.ToJsonString(); }
        }
    }
}
