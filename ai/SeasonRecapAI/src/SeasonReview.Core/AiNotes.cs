using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace SeasonReview
{
    /// <summary>
    /// v5.22 (GitHub #2, jacob "좋은 제안은 다음 업데이트에"): the person's own story notes for the AI, written in 야고비
    /// (⚙️ AI 고르기 › 📝 내 설정): one note about the world of this career ("구단주는 팬 출신이다") and short notes per
    /// player ("이 선수는 감독의 아들이다"). They go into every AI request next to [BepInEx config] AI.ExtraRequest.
    /// Kept in the person's app-data folder, never sent anywhere but to the AI they picked.
    /// </summary>
    internal static class AiNotes
    {
        internal const int WorldMax = 1500, PlayerMax = 200, PlayersMax = 40;

        internal sealed class Data
        {
            public string World { get; set; } = "";
            public Dictionary<string, string> Players { get; set; } = new();
        }

        /// <summary>Where the notes live. Tests point this elsewhere.</summary>
        internal static string NotesPath = DefaultPath();

        private static string DefaultPath()
        {
            try { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Yagobi", "ai-notes.json"); }
            catch (Exception) { return null; }
        }

        private static readonly object Gate = new();

        internal static Data Load()
        {
            lock (Gate)
            {
                try
                {
                    if (NotesPath != null && File.Exists(NotesPath))
                        return JsonSerializer.Deserialize<Data>(File.ReadAllText(NotesPath, Encoding.UTF8)) ?? new Data();
                }
                catch (Exception) { }
                return new Data();
            }
        }

        private static void Store(Data d)
        {
            lock (Gate)
            {
                if (NotesPath == null) return;
                Directory.CreateDirectory(Path.GetDirectoryName(NotesPath));
                File.WriteAllText(NotesPath, JsonSerializer.Serialize(d, new JsonSerializerOptions { WriteIndented = true }), new UTF8Encoding(false));
            }
        }

        private static string Clip(string text, int max)
        {
            text = (text ?? "").Replace("\r", "").Trim();
            return text.Length > max ? text.Substring(0, max) : text;
        }

        /// <summary>{world, players:[{name, note}]} for the page.</summary>
        public static string Json()
        {
            var d = Load();
            var arr = new JsonArray(d.Players.OrderBy(p => p.Key, StringComparer.Ordinal).Select(p => (JsonNode)new JsonObject { ["name"] = p.Key, ["note"] = p.Value }).ToArray());
            return new JsonObject { ["world"] = d.World ?? "", ["players"] = arr, ["worldMax"] = WorldMax, ["playerMax"] = PlayerMax, ["playersMax"] = PlayersMax }.ToJsonString();
        }

        /// <summary>Saves {world, players:[{name, note}]} as sent (the page always sends the whole list).</summary>
        public static string Save(string body)
        {
            try
            {
                var j = JsonNode.Parse(string.IsNullOrWhiteSpace(body) ? "{}" : body);
                var d = new Data { World = Clip(j?["world"] is JsonValue w ? (string)w : "", WorldMax) };
                if (j?["players"] is JsonArray list)
                    foreach (var row in list)
                    {
                        string name = Clip(row?["name"] is JsonValue n ? (string)n : "", 60).Replace("\n", " ");
                        string note = Clip(row?["note"] is JsonValue t ? (string)t : "", PlayerMax).Replace("\n", " ");
                        if (name.Length == 0 || note.Length == 0 || d.Players.Count >= PlayersMax) continue;
                        d.Players[name] = note;
                    }
                Store(d);
                return Json();
            }
            catch (Exception e) { return new JsonObject { ["error"] = "저장하지 못했어요: " + e.Message }.ToJsonString(); }
        }

        /// <summary>
        /// The block that goes into an AI request: the config's extra request (under its own heading), then the
        /// person's story notes. Empty when there is nothing.
        /// </summary>
        public static string Block(string configExtra, string heading)
        {
            var sb = new StringBuilder();
            if (!string.IsNullOrWhiteSpace(configExtra)) sb.Append("\n[").Append(heading).Append("]\n").Append(configExtra.Trim()).Append('\n');
            Data d;
            try { d = Load(); } catch (Exception) { d = new Data(); }
            bool world = !string.IsNullOrWhiteSpace(d.World), players = d.Players.Count > 0;
            if (world || players)
            {
                sb.Append("\n[감독이 정한 이 커리어의 설정] 게임 속 이야기의 설정이야. 글에 자연스럽게 녹여 쓰되, 경기 결과 · 순위 · 기록 같은 숫자를 바꾸지는 마.\n");
                if (world) sb.Append(d.World.Trim()).Append('\n');
                foreach (var p in d.Players.OrderBy(p => p.Key, StringComparer.Ordinal)) sb.Append("- ").Append(p.Key).Append(": ").Append(p.Value).Append('\n');
            }
            sb.Append(AiUsage.ModeLine()); // v5.22: 절약 / 풍부
            return sb.ToString();
        }
    }
}
