using System;
using System.Globalization;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace SeasonReview
{
    // scorer-whole-v1 (jacob 12-24 19:37 KST: the first goal of the season on the old black card, every figure '—'): FM's record names the helper some
    // seconds after the page has sent its card, and a card with another helper was thrown away as a whole. The helper alone is put right here; and a goal the
    // page has told nothing about gets the same drawn card from what the game itself knows, with nothing on it that is not known.
    internal static class FjStoryKit
    {
        private static readonly JsonSerializerOptions Plain = new() { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };
        private static string Last(string name) => name[(name.LastIndexOf(' ') + 1)..];

        /// <summary>The same goal with the helper FM's record names (null or empty = nobody).</summary>
        internal static FjData WithAssist(FjData d, string helper)
        {
            helper = helper?.Trim() ?? ""; if (d == null) return null;
            string was = d.Card?.Ast?.Name ?? d.Ast ?? "";
            var card = d.Card;
            if (card != null)
            {
                int tall = (helper == "" ? 0 : 1) - (card.Ast == null ? 0 : 1);
                card = card with { Ast = helper == "" ? null : new FjAst { Name = helper, Today = "", Line = new() }, H = card.H + tall * (card.V == 2 ? 32 : 44) };
                if (card.Easy is { } easy) card = card with { Easy = easy with { How = How(easy.How, helper) } };
                // whatever was told about the other man goes with him
                if (was != "") card = card with { Moment = null, Rank = card.Rank == null ? null : card.Rank.WithoutAssists() };
            }
            return d.With(card, helper, Story(d.Story, was, helper));
        }

        private static string How(string how, string helper)
        {
            how ??= ""; int at = how.IndexOf("도움 ", StringComparison.Ordinal); if (at >= 0) how = how[..at].TrimEnd(' ', '·');
            return helper == "" ? how : how == "" ? "도움 " + Last(helper) : how + " · 도움 " + Last(helper);
        }

        internal static string Story(string story, string was, string helper)
        {
            if (string.IsNullOrEmpty(story)) return story;
            try
            {
                var o = JsonNode.Parse(story)!.AsObject(); string old = was.Trim() == "" ? "" : Last(was.Trim());
                o["a"] = helper == "" ? "" : "도움 " + Last(helper); o["af"] = helper;
                bool Names(JsonNode n) => old != "" && n != null && n.ToJsonString(Plain).Contains(old, StringComparison.OrdinalIgnoreCase);
                if (o["b"] is JsonArray boxes) for (int i = boxes.Count - 1; i >= 0; i--) if (Names(boxes[i])) boxes.RemoveAt(i);
                if (Names(o["w"])) o["w"] = null;
                return o.ToJsonString(Plain);
            }
            catch (Exception e) when (e is JsonException or InvalidOperationException) { return null; }
        }

        /// <summary>The drawn card for a goal one of theirs put into his own net: which goal of ours it is, never a goal of his.</summary>
        internal static string OwnGoal(FjScore score, string who, string number)
        {
            bool away = score.Side == "a"; int ours = away ? score.As : score.Hs, theirs = away ? score.Hs : score.As, gap = ours - theirs, n = Math.Max(1, ours);
            string minute = FjMoments.Minute(score.Min); who = who?.Trim() ?? "";
            string situation = ours == 1 && theirs == 0 ? "선제골" : gap == 0 ? "동점골" : gap == 1 ? "앞서가는 골" : gap > 1 ? "추가골" : "추격골";
            return new JsonObject
            {
                ["m"] = minute == "" ? "" : minute + "′", ["h"] = "상대 자책골 · " + situation, ["a"] = "", ["af"] = "", ["big"] = 0,
                ["pre"] = "우리 팀", ["n"] = n, ["was"] = n - 1, ["u"] = "번째 골", ["name"] = who, ["who"] = who,
                ["sub"] = (away ? score.Home : score.Away) + " 선수", ["no"] = number ?? "", ["t"] = new JsonArray(),
                ["b"] = new JsonArray(new JsonArray("스코어", gap > 0 ? gap + "골 차 리드" : gap == 0 ? "동점" : -gap + "골 차로 뒤짐", "big", score.Hs + " - " + score.As, ""),
                    new JsonArray("자책골", away ? score.Home : score.Away, "crest")),
                ["w"] = null, ["d"] = new JsonArray(new JsonArray("자책골은 선수 득점 기록에 들어가지 않아요", 0))
            }.ToJsonString(Plain);
        }

        /// <summary>The drawn card without the page. Only what is known is said.</summary>
        internal static string Own(FjEasy easy, FjScore score, string who, string helper, int? season, int? apps)
        {
            int today = Math.Max(1, easy.Matches is { Length: > 0 } m ? m[^1].G ?? 1 : 1); bool known = season >= today; int n = known ? season.Value : today;
            var now = easy.Matches is { Length: > 0 } all ? all[^1] : null; string N(double v, string f) => v.ToString(f, CultureInfo.InvariantCulture);
            string how = easy.How ?? ""; int prime = how.IndexOf('′'); string minute = prime > 0 ? how[..(prime + 1)] : FjMoments.Minute(score.Min) is { Length: > 0 } t ? t + "′" : "";
            string kind = prime >= 0 ? how[(prime + 1)..] : how; int at = kind.IndexOf("도움 ", StringComparison.Ordinal); kind = (at >= 0 ? kind[..at] : kind).Trim(' ', '·');
            string word = today switch { 1 => "", 2 => "멀티골", 3 => "해트트릭", 4 => "포트트릭", _ => today + "골" }, said = easy.Tags is { Length: > 0 } ? easy.Tags[0] : "";
            helper = helper?.Trim() ?? "";
            var boxes = new JsonArray();
            if (known)
            {
                int next = n < 10 ? 10 : (n / 10 + 1) * 10;
                boxes.Add(new JsonArray("이번 시즌", n == 1 ? "시즌 첫 골" : next + "골까지 " + (next - n) + "골", "ring", 100 * n / next, n.ToString(CultureInfo.InvariantCulture)));
            }
            int gap = score.Side == "a" ? score.As - score.Hs : score.Hs - score.As;
            boxes.Add(new JsonArray("스코어", gap > 0 ? gap + "골 차 리드" : gap == 0 ? "동점" : -gap + "골 차로 뒤짐", "big", score.Hs + " - " + score.As, ""));
            if (known && apps > 0 && n > 1) boxes.Add(new JsonArray("경기당 골", apps + "경기 출전", "big", N((double)n / apps.Value, "0.00"), ""));
            var foot = new JsonArray(new JsonArray("오늘 ", 0), new JsonArray(today + "골", 1));
            void Say(string name, string value) { foot.Add(new JsonArray(" · " + name + " ", 0)); foot.Add(new JsonArray(value, 1)); }
            if (now?.Sh >= today) Say("슈팅", now.Sh.Value.ToString(CultureInfo.InvariantCulture));
            if (now?.Xg > 0) Say("기대 득점", N(now.Xg.Value, "0.00"));
            if (now?.R > 0) Say("평점", N(now.R.Value, "0.0"));
            return new JsonObject
            {
                ["m"] = minute, ["h"] = string.Join(" · ", Array.FindAll(new[] { word, said, kind }, x => x != "")), ["a"] = helper == "" ? "" : "도움 " + Last(helper), ["af"] = helper, ["big"] = today >= 3 ? 1 : 0,
                ["pre"] = known ? "시즌" : "오늘", ["n"] = n, ["was"] = n - 1, ["u"] = known ? "호 골" : "골", ["name"] = easy.Name, ["who"] = string.IsNullOrWhiteSpace(who) ? easy.Name : who,
                ["sub"] = (score.Side == "a" ? score.Home : score.Away) + " 상대 · " + (score.Side == "a" ? "원정" : "홈"), ["no"] = easy.Number ?? "", ["t"] = new JsonArray(), ["b"] = boxes, ["w"] = null, ["d"] = foot
            }.ToJsonString(Plain);
        }
    }
}
