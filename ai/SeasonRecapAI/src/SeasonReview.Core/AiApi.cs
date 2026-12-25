using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using System.Threading;

namespace SeasonReview
{
    /// <summary>
    /// v5.19 (jacob: "사람마다 쓰는 AI 다르니까 다 맞춰줘"): besides the command-line tools (Claude Code, Codex, Gemini CLI),
    /// the person may use any AI they have an API key for: Claude, ChatGPT, Gemini, Grok, DeepSeek, OpenRouter, or a
    /// model running on their own PC (Ollama, LM Studio), or any other OpenAI-compatible address. The request goes
    /// straight from this PC to the provider the person picked, with the person's own key; nothing goes anywhere else.
    /// The key is kept in the person's own app-data folder (never in the shared BepInEx config, never sent to the page).
    /// </summary>
    internal static class AiApi
    {
        /// <summary>One AI service: how to talk to it (anthropic / openai / gemini), its address, and where its key may already be.</summary>
        internal sealed class Provider
        {
            public string Id, Label, Kind, BaseUrl, KeyUrl, Note;
            public string[] EnvKeys = Array.Empty<string>();
            public bool NeedsKey = true, Local, EditUrl;
        }

        public static readonly Provider[] Providers =
        {
            new Provider { Id = "anthropic", Label = "Claude (API 키)", Kind = "anthropic", BaseUrl = "https://api.anthropic.com/v1", EnvKeys = new[] { "ANTHROPIC_API_KEY" }, KeyUrl = "https://console.anthropic.com/settings/keys", Note = "Anthropic 콘솔에서 만든 API 키" },
            new Provider { Id = "openai", Label = "ChatGPT (API 키)", Kind = "openai", BaseUrl = "https://api.openai.com/v1", EnvKeys = new[] { "OPENAI_API_KEY" }, KeyUrl = "https://platform.openai.com/api-keys", Note = "OpenAI 플랫폼에서 만든 API 키" },
            new Provider { Id = "gemini", Label = "Gemini (API 키)", Kind = "gemini", BaseUrl = "https://generativelanguage.googleapis.com/v1beta", EnvKeys = new[] { "GEMINI_API_KEY", "GOOGLE_API_KEY" }, KeyUrl = "https://aistudio.google.com/apikey", Note = "Google AI Studio에서 만든 API 키" },
            new Provider { Id = "xai", Label = "Grok (xAI)", Kind = "openai", BaseUrl = "https://api.x.ai/v1", EnvKeys = new[] { "XAI_API_KEY" }, KeyUrl = "https://console.x.ai", Note = "xAI 콘솔에서 만든 API 키" },
            new Provider { Id = "deepseek", Label = "DeepSeek", Kind = "openai", BaseUrl = "https://api.deepseek.com/v1", EnvKeys = new[] { "DEEPSEEK_API_KEY" }, KeyUrl = "https://platform.deepseek.com/api_keys", Note = "DeepSeek 플랫폼에서 만든 API 키" },
            new Provider { Id = "openrouter", Label = "OpenRouter", Kind = "openai", BaseUrl = "https://openrouter.ai/api/v1", EnvKeys = new[] { "OPENROUTER_API_KEY" }, KeyUrl = "https://openrouter.ai/keys", Note = "여러 AI를 키 하나로 (무료 모델도 있어요)" },
            new Provider { Id = "ollama", Label = "Ollama (내 PC)", Kind = "openai", BaseUrl = "http://localhost:11434/v1", NeedsKey = false, Local = true, EditUrl = true, KeyUrl = "https://ollama.com/download", Note = "인터넷·키 없이 내 PC에서 돌리는 AI" },
            new Provider { Id = "lmstudio", Label = "LM Studio (내 PC)", Kind = "openai", BaseUrl = "http://localhost:1234/v1", NeedsKey = false, Local = true, EditUrl = true, KeyUrl = "https://lmstudio.ai", Note = "LM Studio의 로컬 서버를 켜 두세요" },
            new Provider { Id = "custom", Label = "직접 입력 (OpenAI 호환)", Kind = "openai", BaseUrl = "", NeedsKey = false, EditUrl = true, Note = "OpenAI 호환 주소면 어떤 AI든 (키는 필요할 때만)" },
        };

        public static Provider Find(string id) => Providers.FirstOrDefault(p => string.Equals(p.Id, id, StringComparison.OrdinalIgnoreCase));

        // ── Settings (kept in the person's own app-data folder) ─────────────────────

        internal sealed class Settings
        {
            public string Provider { get; set; } = "";
            public Dictionary<string, string> Models { get; set; } = new();
            public Dictionary<string, string> Urls { get; set; } = new();
            public Dictionary<string, string> Keys { get; set; } = new();
        }

        /// <summary>Where the settings live. Tests point this elsewhere.</summary>
        internal static string SettingsPath = DefaultPath();

        private static string DefaultPath()
        {
            try { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Yagobi", "ai-api.json"); }
            catch (Exception) { return null; }
        }

        private static readonly object Gate = new();

        internal static Settings Load()
        {
            lock (Gate)
            {
                try
                {
                    if (SettingsPath != null && File.Exists(SettingsPath))
                        return JsonSerializer.Deserialize<Settings>(File.ReadAllText(SettingsPath, Encoding.UTF8)) ?? new Settings();
                }
                catch (Exception) { }
                return new Settings();
            }
        }

        internal static void Store(Settings s)
        {
            lock (Gate)
            {
                if (SettingsPath == null) return;
                Directory.CreateDirectory(Path.GetDirectoryName(SettingsPath));
                File.WriteAllText(SettingsPath, JsonSerializer.Serialize(s, new JsonSerializerOptions { WriteIndented = true }), new UTF8Encoding(false));
            }
        }

        private static string Get(Dictionary<string, string> d, string k) => d != null && k != null && d.TryGetValue(k, out var v) && !string.IsNullOrWhiteSpace(v) ? v.Trim() : null;

        /// <summary>The key for a provider: the one saved in 야고비, else one already in the PC's environment variables.</summary>
        internal static string KeyFor(Settings s, Provider p, out string from)
        {
            from = null;
            if (p == null) return null;
            var k = Get(s?.Keys, p.Id);
            if (k != null) { from = "saved"; return k; }
            foreach (var name in p.EnvKeys)
            {
                string v = null;
                try { v = Environment.GetEnvironmentVariable(name); if (string.IsNullOrWhiteSpace(v)) v = Environment.GetEnvironmentVariable(name, EnvironmentVariableTarget.User); } catch (Exception) { }
                if (!string.IsNullOrWhiteSpace(v)) { from = name; return v.Trim(); }
            }
            return null;
        }

        // ── v5.22 (GitHub #2): a model for the signed-in tools too (Claude Code, Codex, Gemini CLI) ──
        private static readonly System.Text.RegularExpressions.Regex ModelName = new("^[A-Za-z0-9][A-Za-z0-9._:/\\-\\[\\]]{0,79}$");

        /// <summary>The model picked for a tool in ⚙️ AI 고르기, or null (the tool's own default). Only plain model names pass.</summary>
        public static string CliModel(string engine)
        {
            string m = Get(Load().Models, "cli-" + engine);
            return m != null && ModelName.IsMatch(m) ? m : null;
        }

        /// <summary>" · gpt-5-codex" when a model is picked for the tool, else "".</summary>
        internal static string CliModelTag(string engine) { try { var m = CliModel(engine); return m != null ? " · " + m : ""; } catch (Exception) { return ""; } }

        /// <summary>The model the tool itself is set to (its own settings file), shown as "도구 설정: …"; null when unknown.</summary>
        internal static string CliToolModel(string engine)
        {
            try
            {
                string home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
                if (engine == "codex")
                {
                    string f = Path.Combine(home, ".codex", "config.toml");
                    if (!File.Exists(f)) return null;
                    foreach (var line in File.ReadLines(f))
                    {
                        var t = line.Trim();
                        if (t.StartsWith("[")) break; // only the top-level model, not a profile's
                        var m = Regex.Match(t, "^model\\s*=\\s*\"([^\"]+)\"");
                        if (m.Success) return m.Groups[1].Value;
                    }
                    return null;
                }
                string json = engine == "claude" ? Path.Combine(home, ".claude", "settings.json") : engine == "gemini" ? Path.Combine(home, ".gemini", "settings.json") : null;
                if (json == null || !File.Exists(json)) return null;
                var j = JsonNode.Parse(File.ReadAllText(json, Encoding.UTF8));
                var node = j?["model"];
                if (node is JsonValue v) return (string)v;
                if (node is JsonObject o && o["name"] is JsonValue n) return (string)n;
            }
            catch (Exception) { }
            return null;
        }

        internal static string UrlFor(Settings s, Provider p) => (Get(s?.Urls, p?.Id) ?? p?.BaseUrl ?? "").TrimEnd('/');

        /// <summary>True when the picked provider can be asked (a key where one is needed, an address).</summary>
        public static bool Ready()
        {
            var s = Load(); var p = Find(s.Provider);
            if (p == null || UrlFor(s, p).Length == 0) return false;
            return !p.NeedsKey || KeyFor(s, p, out _) != null;
        }

        /// <summary>
        /// v5.19.5: for 자동 only. A picked AI on the person's own PC (Ollama, LM Studio) counts only while its
        /// server answers; otherwise 자동 kept sending every request to a closed localhost:1234 and failed each time.
        /// </summary>
        public static bool ReadyForAuto()
        {
            if (!Ready()) return false;
            var s = Load(); var p = Find(s.Provider);
            return p == null || !p.Local || LocalUp(UrlFor(s, p));
        }

        private static readonly Dictionary<string, (DateTime At, bool Up)> UpCache = new();

        /// <summary>True when something listens at the address (a quick connect, remembered for 20 seconds).</summary>
        internal static bool LocalUp(string url)
        {
            if (Fake != null) return true;
            if (!Uri.TryCreate(url, UriKind.Absolute, out var uri)) return false;
            string k = uri.Host + ":" + uri.Port;
            lock (UpCache) if (UpCache.TryGetValue(k, out var c) && (DateTime.UtcNow - c.At).TotalSeconds < 20) return c.Up;
            bool up = false;
            try
            {
                using var tcp = new System.Net.Sockets.TcpClient();
                var t = tcp.ConnectAsync(uri.Host, uri.Port);
                up = t.Wait(700) && tcp.Connected;
            }
            catch (Exception) { up = false; }
            lock (UpCache) UpCache[k] = (DateTime.UtcNow, up);
            return up;
        }

        /// <summary>"Gemini API", "Ollama", … for the page and the report's bylines.</summary>
        public static string Label()
        {
            var s = Load(); var p = Find(s.Provider);
            if (p == null) return "AI";
            string m = Get(s.Models, p.Id);
            string name = p.Id switch { "anthropic" => "Claude", "openai" => "ChatGPT", "gemini" => "Gemini", "xai" => "Grok", "deepseek" => "DeepSeek", "openrouter" => "OpenRouter", "ollama" => "Ollama", "lmstudio" => "LM Studio", _ => "AI" };
            return m != null && (p.Id is "openrouter" or "ollama" or "lmstudio" or "custom") ? name + " · " + ShortModel(m) : name;
        }

        private static string ShortModel(string m) { int i = m.LastIndexOf('/'); m = i >= 0 ? m.Substring(i + 1) : m; return m.Length > 28 ? m.Substring(0, 28) : m; }

        // ── Asking ───────────────────────────────────────────────────────────────

        /// <summary>Test hook: replaces the network (request → status and body).</summary>
        internal static Func<HttpRequestMessage, (int, string)> Fake;

        private static (int status, string body) Send(HttpRequestMessage req, int timeoutSeconds, CancellationToken cancel)
        {
            if (Fake != null) return Fake(req);
            using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(Math.Max(10, timeoutSeconds)) };
            try
            {
                using var res = http.SendAsync(req, cancel).GetAwaiter().GetResult();
                return ((int)res.StatusCode, res.Content.ReadAsStringAsync().GetAwaiter().GetResult());
            }
            catch (OperationCanceledException) when (!cancel.IsCancellationRequested) { throw new TimeoutException("timed out: AI 서버가 " + timeoutSeconds + "초 안에 답하지 않았어요"); }
            catch (HttpRequestException e) { throw new InvalidOperationException("network error (연결 실패): " + e.Message); }
        }

        internal static HttpRequestMessage Req(HttpMethod m, string url, Provider p, string key, string json = null)
        {
            var r = new HttpRequestMessage(m, url);
            if (p.Kind == "anthropic") { if (key != null) r.Headers.Add("x-api-key", key); r.Headers.Add("anthropic-version", "2023-06-01"); }
            else if (p.Kind == "gemini") { if (key != null) r.Headers.Add("x-goog-api-key", key); }
            else if (key != null) r.Headers.Add("Authorization", "Bearer " + key);
            if (json != null) r.Content = new StringContent(json, Encoding.UTF8, "application/json");
            return r;
        }

        /// <summary>Test hook: how a retry waits (tests make it instant).</summary>
        internal static Action<TimeSpan, CancellationToken> Sleep = (t, c) => { if (c.WaitHandle.WaitOne(t)) c.ThrowIfCancellationRequested(); };

        /// <summary>Seconds to wait before sending again, or -1 for "do not". Only 429 (a per-minute limit, not a daily
        /// one) and 500/502/503/504 (a busy server) are retried, at most twice.</summary>
        internal static double RetryWait(int status, string body, int attempt)
        {
            if (attempt >= 2) return -1;
            bool busy = status == 500 || status == 502 || status == 503 || status == 504;
            if (status != 429 && !busy) return -1;
            if (status == 429 && DailyQuota(body)) return -1;   // waiting seconds will not bring back a daily allowance
            double hint = 0;
            var m = Regex.Match(body ?? "", "\"retryDelay\"\\s*:\\s*\"(\\d+(?:\\.\\d+)?)s\"");
            if (m.Success) double.TryParse(m.Groups[1].Value, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out hint);
            double fallback = status == 429 ? (attempt == 0 ? 8 : 20) : (attempt == 0 ? 3 : 8);
            return Math.Min(30, hint > 0 ? hint + 1 : fallback);
        }

        /// <summary>The 429 says a per-day allowance is used up (Gemini names the quota "…PerDay…").</summary>
        internal static bool DailyQuota(string body) => Regex.IsMatch(body ?? "", "PerDay|per day|daily", RegexOptions.IgnoreCase);

        /// <summary>Turns an HTTP failure into a short reason the 문제 해결 window recognises (401, 429, …).</summary>
        internal static Exception Fail(Provider p, int status, string body)
        {
            string msg = null;
            try
            {
                var j = JsonNode.Parse(body);
                var e = j is JsonArray a && a.Count > 0 ? a[0]?["error"] : j?["error"];
                msg = e is JsonObject eo ? Str(eo, "message") : e is JsonValue ? (string)e : Str(j as JsonObject, "message");
            }
            catch (Exception) { }
            if (string.IsNullOrWhiteSpace(msg)) msg = (body ?? "").Trim();
            if (msg.Length > 220) msg = msg.Substring(0, 220) + "…";
            string why = status switch
            {
                401 or 403 => "401 unauthorized: API 키가 맞지 않거나 권한이 없어요",
                402 => "402 결제 필요: 크레딧이나 결제 수단을 확인해 주세요 (quota)",
                404 => "404: 모델 이름이나 주소를 찾지 못했어요",
                429 when p.Kind == "gemini" && DailyQuota(body) => "429 rate limit · quota: Gemini 하루 사용량을 다 썼어요. 무료 키는 하루 요청 수가 정해져 있어서 한국 시간 오후 4~5시(미국 서부 자정)에 다시 채워져요. ⚙️ AI 고르기에서 flash-lite처럼 가벼운 모델을 고르면 한도가 더 넉넉해요",
                429 when p.Kind == "gemini" => "429 rate limit · quota: Gemini 분당 사용량 한도에 걸렸어요 (무료 키는 1분에 보낼 수 있는 요청 수가 적어요). 두 번 다시 보내 봤는데도 안 됐어요. 1분쯤 뒤 다시 해 주세요. ⚙️ AI 고르기에서 flash-lite처럼 가벼운 모델을 고르면 한도가 더 넉넉해요",
                429 => "429 rate limit · quota: 사용량 한도에 걸렸어요",
                503 when p.Kind == "gemini" => "503 서버 오류: 지금 Google Gemini 서버가 붐벼요 (내 키나 설정 문제가 아니에요). 두 번 다시 보내 봤는데도 안 됐어요. 잠시 뒤 다시 하거나, ⚙️ AI 고르기에서 다른 Gemini 모델(예: flash-lite)을 골라 보세요",
                >= 500 => status + " 서버 오류: AI 서버가 바빠요. 잠시 뒤 다시 해 주세요",
                _ => status + " 오류",
            };
            return new InvalidOperationException(p.Label + " — " + why + (msg.Length > 0 ? " (" + msg + ")" : ""));
        }

        /// <summary>Sends the request to the picked provider and returns its text answer. Throws with a short reason.</summary>
        public static string Ask(string prompt, int timeoutSeconds, CancellationToken cancel = default, byte[] image = null)
        {
            var s = Load(); var p = Find(s.Provider) ?? throw new InvalidOperationException("AI가 아직 골라지지 않았어요 (⚙️ AI 고르기)");
            string url = UrlFor(s, p); if (url.Length == 0) throw new InvalidOperationException("not found: " + p.Label + " 주소가 비어 있어요");
            string key = KeyFor(s, p, out _);
            if (p.NeedsKey && key == null) throw new InvalidOperationException("401 unauthorized: " + p.Label + " API 키가 없어요 (⚙️ AI 고르기에서 넣어 주세요)");
            string model = Get(s.Models, p.Id);
            try
            {
                if (model == null)
                {
                    model = PickModel(p, ListModels(p, url, key, 30, cancel));
                    if (model == null) throw new InvalidOperationException("404: " + p.Label + "에서 쓸 수 있는 모델을 찾지 못했어요 (⚙️ AI 고르기에서 모델을 골라 주세요)");
                    try { var s2 = Load(); s2.Models[p.Id] = model; Store(s2); } catch (Exception) { }
                }
                return Call(p, url, key, model, prompt, timeoutSeconds, cancel, image);
            }
            catch (InvalidOperationException e) when (p.Local && e.Message.StartsWith("network error", StringComparison.Ordinal))
            {
                // The AI on this PC is not running: say which one and what to do, not only "connection refused".
                string name = p.Label.Replace(" (내 PC)", ""), at = Uri.TryCreate(url, UriKind.Absolute, out var u) ? u.Host + ":" + u.Port : url;
                throw new InvalidOperationException("network error (연결 실패): 내 PC의 " + name + "(" + at + ")가 꺼져 있어요. "
                    + name + "을(를) 켜고 서버를 시작하거나, ⚙️ AI 고르기에서 다른 AI를 골라 💾 저장해 주세요.", e);
            }
        }

        /// <summary>shot-v1: true when the picked model reads pictures. The big services do; DeepSeek only with its flash model, a
        /// model on this PC (or behind an own address) only when its name says it is a vision model.</summary>
        public static bool Sees()
        {
            var s = Load(); var p = Find(s.Provider);
            return p != null && Sees(p, Get(s.Models, p.Id));
        }

        internal static bool Sees(Provider p, string model) => p.Id switch
        {
            "anthropic" or "openai" or "gemini" or "xai" => true,
            "deepseek" => model != null && Regex.IsMatch(model, "flash", RegexOptions.IgnoreCase),
            _ => model != null && Regex.IsMatch(model, "vision|llava|[-_.:/]?vl\\b|\\dvl|gemma-?3|gemma-?4|pixtral|minicpm-v|moondream|claude|gpt-[4-9]|gemini|grok|llama-?4|mistral-small-?3|omni", RegexOptions.IgnoreCase),
        };

        /// <summary>The user's message: plain text, or the picture and the text in the shape this service wants.</summary>
        internal static JsonNode Content(Provider p, string prompt, byte[] image)
        {
            if (image == null) return p.Kind == "gemini" ? new JsonArray(new JsonObject { ["text"] = prompt }) : JsonValue.Create(prompt);
            string mime = AiEngines.Mime(image), data = Convert.ToBase64String(image);
            return p.Kind switch
            {
                "anthropic" => new JsonArray(new JsonObject { ["type"] = "image", ["source"] = new JsonObject { ["type"] = "base64", ["media_type"] = mime, ["data"] = data } }, new JsonObject { ["type"] = "text", ["text"] = prompt }),
                "gemini" => new JsonArray(new JsonObject { ["inline_data"] = new JsonObject { ["mime_type"] = mime, ["data"] = data } }, new JsonObject { ["text"] = prompt }),
                _ => new JsonArray(new JsonObject { ["type"] = "text", ["text"] = prompt }, new JsonObject { ["type"] = "image_url", ["image_url"] = new JsonObject { ["url"] = "data:" + mime + ";base64," + data } }),
            };
        }

        internal static string Call(Provider p, string url, string key, string model, string prompt, int timeoutSeconds, CancellationToken cancel, byte[] image = null)
        {
            var content = Content(p, prompt, image);
            string json; string endpoint;
            if (p.Kind == "anthropic")
            {
                endpoint = url + "/messages";
                json = new JsonObject { ["model"] = model, ["max_tokens"] = 16000, ["messages"] = new JsonArray(new JsonObject { ["role"] = "user", ["content"] = content }) }.ToJsonString();
            }
            else if (p.Kind == "gemini")
            {
                string m = model.StartsWith("models/", StringComparison.Ordinal) ? model : "models/" + model;
                endpoint = url + "/" + m + ":generateContent";
                json = new JsonObject { ["contents"] = new JsonArray(new JsonObject { ["role"] = "user", ["parts"] = content }) }.ToJsonString();
            }
            else
            {
                endpoint = url + "/chat/completions";
                json = new JsonObject { ["model"] = model, ["stream"] = false, ["messages"] = new JsonArray(new JsonObject { ["role"] = "user", ["content"] = content }) }.ToJsonString();
            }
            // v5.21.7 (FM코리아 "제미나이 API로 쓰는데 맨날 AI가 바빠서 오류"): Gemini answers 503 "overloaded" often and 429 the
            // moment a free-tier minute is used up. A short wait usually clears both, so the request is sent again up to
            // twice (the service's own retry hint when it gives one, never past the time left for this answer).
            var started = DateTime.UtcNow;
            int status; string body; int attempt = 0;
            while (true)
            {
                (status, body) = Send(Req(HttpMethod.Post, endpoint, p, key, json), timeoutSeconds, cancel);
                if (status >= 200 && status < 300) break;
                double wait = RetryWait(status, body, attempt);
                if (wait < 0 || (DateTime.UtcNow - started).TotalSeconds + wait > timeoutSeconds * 0.6) throw Fail(p, status, body);
                attempt++;
                Sleep(TimeSpan.FromSeconds(wait), cancel);
            }
            string text = Text(p, body, out string stop);
            if (string.IsNullOrWhiteSpace(text))
                throw new InvalidOperationException(p.Label + " gave an empty answer (비어 있음)" + (stop != null ? " · " + stop : ""));
            if (!Testing) { Tokens(p, body, out long inTok, out long outTok); AiUsage.Record(Label() + (Label().Contains(" · ") ? "" : " · " + ShortModel(model)), inTok, outTok, prompt, text); }
            return text;
        }

        /// <summary>True while ⚙️ AI 고르기 runs its one-line test (not counted as use).</summary>
        [ThreadStatic] internal static bool Testing;

        /// <summary>v5.22: the token counts the provider reported (-1 when it did not).</summary>
        internal static void Tokens(Provider p, string body, out long inTok, out long outTok)
        {
            inTok = -1; outTok = -1;
            try
            {
                var j = JsonNode.Parse(body);
                long N(JsonNode n) => n is JsonValue v ? (long)(double)v : -1;
                if (p.Kind == "anthropic") { var u = j?["usage"]; inTok = N(u?["input_tokens"]); outTok = N(u?["output_tokens"]); }
                else if (p.Kind == "gemini") { var u = j?["usageMetadata"]; inTok = N(u?["promptTokenCount"]); outTok = N(u?["candidatesTokenCount"]); long th = N(u?["thoughtsTokenCount"]); if (outTok >= 0 && th > 0) outTok += th; }
                else { var u = j?["usage"]; inTok = N(u?["prompt_tokens"]); outTok = N(u?["completion_tokens"]); }
            }
            catch (Exception) { inTok = -1; outTok = -1; }
        }

        /// <summary>The answer's text from each kind of reply.</summary>
        internal static string Text(Provider p, string body, out string stop)
        {
            stop = null;
            var j = JsonNode.Parse(body);
            var sb = new StringBuilder();
            if (p.Kind == "anthropic")
            {
                stop = (string)j?["stop_reason"];
                foreach (var c in j?["content"]?.AsArray() ?? new JsonArray()) if ((string)c?["type"] == "text") sb.Append((string)c["text"]);
                if (stop == "refusal" && sb.Length == 0) throw new InvalidOperationException(p.Label + " declined this request (refusal)");
            }
            else if (p.Kind == "gemini")
            {
                var cand = j?["candidates"]?.AsArray()?.FirstOrDefault();
                stop = (string)cand?["finishReason"] ?? (string)j?["promptFeedback"]?["blockReason"];
                foreach (var part in cand?["content"]?["parts"]?.AsArray() ?? new JsonArray()) if (part?["thought"] == null || !(bool)part["thought"]) sb.Append((string)part?["text"]);
            }
            else
            {
                var ch = j?["choices"]?.AsArray()?.FirstOrDefault();
                stop = (string)ch?["finish_reason"];
                var content = ch?["message"]?["content"];
                if (content is JsonValue) sb.Append((string)content);
                else foreach (var part in content?.AsArray() ?? new JsonArray()) sb.Append((string)part?["text"]);
            }
            // Local reasoning models (DeepSeek-R1, Qwen…) write their thinking in <think> tags before the answer.
            return Regex.Replace(sb.ToString(), "<think>[\\s\\S]*?</think>", "").Trim();
        }

        // ── Models ───────────────────────────────────────────────────────────────

        internal sealed class Model { public string Id; public long Created; }

        /// <summary>The models this key can use, newest first where the service says so.</summary>
        internal static List<Model> ListModels(Provider p, string url, string key, int timeoutSeconds, CancellationToken cancel = default)
        {
            var list = new List<Model>();
            string endpoint = p.Kind == "gemini" ? url + "/models?pageSize=200" : url + "/models" + (p.Kind == "anthropic" ? "?limit=100" : "");
            var (status, body) = Send(Req(HttpMethod.Get, endpoint, p, key), timeoutSeconds, cancel);
            if (status < 200 || status >= 300) throw Fail(p, status, body);
            var j = JsonNode.Parse(body);
            if (p.Kind == "gemini")
            {
                foreach (var m in j?["models"]?.AsArray() ?? new JsonArray())
                {
                    var how = m?["supportedGenerationMethods"]?.AsArray()?.Select(x => (string)x).ToList() ?? new List<string>();
                    string name = (string)m?["name"];
                    if (name != null && how.Contains("generateContent")) list.Add(new Model { Id = name.StartsWith("models/") ? name.Substring(7) : name });
                }
            }
            else
            {
                foreach (var m in j?["data"]?.AsArray() ?? new JsonArray())
                {
                    string id = (string)m?["id"]; if (string.IsNullOrEmpty(id)) continue;
                    long created = 0; try { created = m["created"] != null ? (long)m["created"] : 0; } catch (Exception) { }
                    list.Add(new Model { Id = id, Created = created });
                }
            }
            return list;
        }

        private static readonly Regex NotChat = new("embed|audio|realtime|transcri|tts|speech|image|dall-e|whisper|moderation|search|computer-use|instruct|davinci|babbage|-live|veo|imagen|aqa|learnlm|gemma-3n", RegexOptions.IgnoreCase);

        /// <summary>
        /// A sensible model when the person has not picked one: a current, general one that is not the priciest
        /// (the person pays for it). They can pick another in ⚙️ AI 고르기.
        /// </summary>
        internal static string PickModel(Provider p, List<Model> list)
        {
            var chat = list.Where(m => !NotChat.IsMatch(m.Id)).ToList();
            if (chat.Count == 0) return list.FirstOrDefault()?.Id;
            switch (p.Id)
            {
                case "anthropic":
                    // The service lists the newest first: the newest Sonnet, else the newest of any.
                    return (chat.FirstOrDefault(m => m.Id.Contains("sonnet")) ?? chat[0]).Id;
                case "openai":
                    {
                        var gpt = chat.Where(m => Regex.IsMatch(m.Id, "^(gpt|o\\d)", RegexOptions.IgnoreCase) && !Regex.IsMatch(m.Id, "nano|codex|oss|chat-latest|\\d{4}-\\d{2}-\\d{2}|preview", RegexOptions.IgnoreCase)).ToList();
                        var pool = gpt.Count > 0 ? gpt : chat;
                        return pool.OrderByDescending(m => m.Created).ThenBy(m => m.Id.Length).First().Id;
                    }
                case "gemini":
                    {
                        var flash = chat.Where(m => Regex.IsMatch(m.Id, "^gemini-[\\d.]+-flash$", RegexOptions.IgnoreCase)).ToList();
                        if (flash.Count == 0) flash = chat.Where(m => m.Id.Contains("flash") && !m.Id.Contains("lite") && !m.Id.Contains("exp")).ToList();
                        var pool = flash.Count > 0 ? flash : chat;
                        return pool.OrderByDescending(m => Version(m.Id)).First().Id;
                    }
                default:
                    return chat[0].Id;
            }
        }

        private static double Version(string id)
        {
            var m = Regex.Match(id, "(\\d+(?:\\.\\d+)?)");
            return m.Success && double.TryParse(m.Groups[1].Value, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var v) ? v : 0;
        }

        // ── The page's ⚙️ AI 고르기 window ────────────────────────────────────────────

        /// <summary>Reads and writes the engine setting (BepInEx config "AI/Engine"), set by the plugin at start-up.</summary>
        public static Func<string> GetEngine = () => "auto";
        public static Action<string> SetEngine = _ => { };

        private static string Mask(string key) => string.IsNullOrEmpty(key) ? null : key.Length <= 8 ? "••••" : key.Substring(0, Math.Min(4, key.Length - 4)) + "••••" + key.Substring(key.Length - 4);

        /// <summary>Everything the window shows. Keys are only ever shown masked.</summary>
        public static string SetupJson()
        {
            var s = Load();
            var o = new JsonObject
            {
                ["engine"] = GetEngine() ?? "auto",
                ["provider"] = s.Provider ?? "",
                ["ready"] = Ready(),
                ["label"] = Label(),
                ["cli"] = new JsonArray(AiEngines.All.Select(n => (JsonNode)new JsonObject { ["id"] = n, ["found"] = AiEngines.Find(n) != null, ["model"] = Get(s.Models, "cli-" + n) ?? "", ["toolModel"] = CliToolModel(n) ?? "" }).ToArray()),
            };
            // v5.22 (GitHub #2): which AI and model actually write now (자동 included), for "지금 쓰는 AI".
            try
            {
                string picked = AiEngines.Pick(GetEngine());
                if (picked != null)
                {
                    var pp = Find(s.Provider);
                    o["using"] = picked;
                    o["usingModel"] = picked == "api" ? (pp != null ? Get(s.Models, pp.Id) : null) ?? "자동"
                        : CliModel(picked) ?? (CliToolModel(picked) is string tm ? tm + " (도구 설정)" : "도구 기본값");
                }
            }
            catch (Exception) { }
            var arr = new JsonArray();
            foreach (var p in Providers)
            {
                string key = KeyFor(s, p, out string from);
                arr.Add(new JsonObject
                {
                    ["id"] = p.Id, ["label"] = p.Label, ["kind"] = p.Kind, ["note"] = p.Note, ["keyUrl"] = p.KeyUrl,
                    ["needsKey"] = p.NeedsKey, ["local"] = p.Local, ["editUrl"] = p.EditUrl,
                    ["url"] = UrlFor(s, p), ["defaultUrl"] = p.BaseUrl,
                    ["model"] = Get(s.Models, p.Id) ?? "",
                    ["key"] = Mask(key), ["keyFrom"] = from,
                });
            }
            o["providers"] = arr;
            return o.ToJsonString();
        }

        private static string Str(JsonNode j, string k) { try { return j?[k] is JsonValue v ? (string)v : null; } catch (Exception) { return null; } }

        /// <summary>
        /// Saves the window's choices: {engine, provider, model, url, key, clearKey}. A key is saved only when one was
        /// typed (an empty box keeps the saved one).
        /// </summary>
        public static string Save(string body)
        {
            try
            {
                var j = JsonNode.Parse(string.IsNullOrWhiteSpace(body) ? "{}" : body);
                var s = Load();
                string prov = Str(j, "provider");
                if (prov != null) { var p = Find(prov); s.Provider = p != null ? p.Id : ""; }
                // v5.22 (GitHub #2): {for: "cli-codex", model} picks the model of a signed-in tool ("" = the tool's default).
                string forId = Str(j, "for");
                if (forId != null && forId.StartsWith("cli-", StringComparison.Ordinal) && AiEngines.All.Contains(forId.Substring(4)))
                {
                    string cm = Str(j, "model");
                    if (cm != null)
                    {
                        cm = cm.Trim();
                        if (cm.Length == 0) s.Models.Remove(forId);
                        else if (ModelName.IsMatch(cm)) s.Models[forId] = cm;
                        else return new JsonObject { ["error"] = "모델 이름에는 영문 · 숫자 · . - _ : / 만 쓸 수 있어요." }.ToJsonString();
                    }
                }
                var cur = Find(forId ?? s.Provider);
                if (cur != null)
                {
                    string model = Str(j, "model"); if (model != null) { if (model.Trim().Length == 0) s.Models.Remove(cur.Id); else s.Models[cur.Id] = model.Trim(); }
                    string url = Str(j, "url"); if (url != null && cur.EditUrl) { if (url.Trim().Length == 0 || url.Trim().TrimEnd('/') == cur.BaseUrl) s.Urls.Remove(cur.Id); else s.Urls[cur.Id] = url.Trim().TrimEnd('/'); }
                    string key = Str(j, "key"); if (!string.IsNullOrWhiteSpace(key)) s.Keys[cur.Id] = key.Trim();
                    if (j?["clearKey"] is JsonValue ck && (bool)ck) s.Keys.Remove(cur.Id);
                }
                Store(s);
                string engine = Str(j, "engine");
                if (engine != null && (engine == "auto" || engine == "api" || engine == "manual" || engine == "off" || AiEngines.All.Contains(engine))) SetEngine(engine);
                return SetupJson();
            }
            catch (Exception e) { return new JsonObject { ["error"] = "저장하지 못했어요: " + e.Message }.ToJsonString(); }
        }

        /// <summary>The model list for one provider (with the key typed in the box, if any, else the saved one).</summary>
        public static string ModelsJson(string body)
        {
            var j = SafeParse(body); var s = Load(); var p = Find(Str(j, "provider") ?? s.Provider);
            if (p == null) return "{\"error\":\"AI를 먼저 골라 주세요\"}";
            try
            {
                string key = Str(j, "key"); if (string.IsNullOrWhiteSpace(key)) key = KeyFor(s, p, out _);
                string url = (Str(j, "url") is string u && u.Trim().Length > 0 && p.EditUrl ? u.Trim() : UrlFor(s, p)).TrimEnd('/');
                if (p.NeedsKey && key == null) return "{\"error\":\"API 키를 먼저 넣어 주세요\"}";
                var list = ListModels(p, url, key, 20);
                var ids = list.Where(m => !NotChat.IsMatch(m.Id)).Select(m => m.Id).ToList();
                if (ids.Count == 0) ids = list.Select(m => m.Id).ToList();
                return new JsonObject { ["models"] = new JsonArray(ids.Take(300).Select(x => (JsonNode)x).ToArray()), ["pick"] = PickModel(p, list) }.ToJsonString();
            }
            catch (Exception e) { return new JsonObject { ["error"] = e.Message }.ToJsonString(); }
        }

        /// <summary>A one-line test with what is in the window (not saved yet): answers "OK" when it works.</summary>
        public static string TestJson(string body)
        {
            var j = SafeParse(body); var s = Load(); var p = Find(Str(j, "provider") ?? s.Provider);
            if (p == null) return "{\"ok\":false,\"error\":\"AI를 먼저 골라 주세요\"}";
            var t0 = DateTime.UtcNow;
            try
            {
                string key = Str(j, "key"); if (string.IsNullOrWhiteSpace(key)) key = KeyFor(s, p, out _);
                string url = (Str(j, "url") is string u && u.Trim().Length > 0 && p.EditUrl ? u.Trim() : UrlFor(s, p)).TrimEnd('/');
                if (url.Length == 0) return "{\"ok\":false,\"error\":\"주소를 넣어 주세요\"}";
                if (p.NeedsKey && key == null) return "{\"ok\":false,\"error\":\"API 키를 먼저 넣어 주세요\"}";
                string model = Str(j, "model"); if (string.IsNullOrWhiteSpace(model)) model = Get(s.Models, p.Id);
                if (string.IsNullOrWhiteSpace(model)) model = PickModel(p, ListModels(p, url, key, 20));
                if (model == null) return "{\"ok\":false,\"error\":\"쓸 수 있는 모델을 찾지 못했어요\"}";
                string said;
                Testing = true;
                try { said = Call(p, url, key, model, "연결 시험이에요. 한국어로 아주 짧게, 축구 감독에게 응원 한마디만 해 주세요.", 60, default); }
                finally { Testing = false; }
                return new JsonObject { ["ok"] = true, ["model"] = model, ["said"] = said.Length > 160 ? said.Substring(0, 160) + "…" : said, ["ms"] = (int)(DateTime.UtcNow - t0).TotalMilliseconds }.ToJsonString();
            }
            catch (Exception e) { return new JsonObject { ["ok"] = false, ["error"] = e.Message }.ToJsonString(); }
        }

        private static JsonNode SafeParse(string body) { try { return JsonNode.Parse(string.IsNullOrWhiteSpace(body) ? "{}" : body); } catch (Exception) { return new JsonObject(); } }
    }
}
