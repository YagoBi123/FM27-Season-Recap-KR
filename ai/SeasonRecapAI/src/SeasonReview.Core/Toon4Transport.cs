using System;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    /// <summary>One explicitly approved, direct text request. No model lookup or provider probe.</summary>
    internal static class Toon4Transport
    {
        // The two drafts include eight full scene descriptions. This is a cap, not the quote.
        private const int OutputCap = 3072;
        // Reasoning models count hidden thinking inside the output cap (OpenAI max_completion_tokens,
        // Gemini maxOutputTokens). Ask for the lowest thinking level and give them more room, shown
        // in the dialog, so one paid call does not end cut off with nothing to show (Fable toon4 FIX-1).
        private const int ReasoningCap = 8192;
        internal static bool Reasons(string kind, string model) =>
            (kind == "openai" && model.StartsWith("gpt-5", StringComparison.Ordinal)) ||
            (kind == "gemini" && !Regex.IsMatch(model, @"^gemini-(?:1|2\.0)[.-]"));
        internal static int CapFor(string kind, string model) => Reasons(kind, model) ? ReasoningCap : OutputCap;
        // gpt-5 (first release) knows "minimal"; gpt-5.1 and later know "none".
        internal static string OpenAiEffort(string model) => model.StartsWith("gpt-5.", StringComparison.Ordinal) ? "none" : "minimal";
        internal static object GeminiThinking(string model) =>
            model.StartsWith("gemini-2.5-pro", StringComparison.Ordinal) ? new { thinkingBudget = 128 } :
            model.StartsWith("gemini-2.5", StringComparison.Ordinal) ? new { thinkingBudget = 0 } :
            (object)new { thinkingLevel = "low" };

        internal sealed class Plan
        {
            public string Provider { get; init; }
            public string Model { get; init; }
            public int Limit { get; init; } = OutputCap;
            public long Input { get; init; }
            public long Example { get; init; }
            internal string Fingerprint { get; init; }
            internal string Prompt { get; init; }
            internal string Endpoint { get; init; }
            internal string Body { get; init; }
            internal string Policy { get; init; }
            internal long Reserve { get; init; }
        }

        internal sealed class Receipt
        {
            public string id { get; init; }
            public string provider { get; init; }
            public string model { get; init; }
            public long? input { get; init; }
            public long? output { get; init; }
            public int image => 0;
            public long? total => input + output;
            public string unit => "토큰";
            public string source { get; init; } = "unknown";
        }

        internal sealed class Result
        {
            public string Text { get; init; }
            public string Error { get; init; }
            public Receipt Usage { get; init; }
        }

        internal static Plan Quote(string configured, string prompt) => Prepare(configured, prompt, out _);

        private static Plan Prepare(string configured, string prompt, out string key)
        {
            string engine = (configured ?? "auto").Trim().ToLowerInvariant();
            // Automatic engine selection prefers CLI. Do not silently switch a CLI user to a paid API.
            if (engine is not ("api" or "auto") ||
                (engine == "auto" && AiEngines.All.Any(engineName => AiEngines.Find(engineName) != null)))
                throw new InvalidOperationException("한 번만 전송할 수 있도록 AI 설정에서 텍스트 API 모델을 직접 선택해 주세요.");
            if (string.IsNullOrWhiteSpace(prompt) || prompt.Length > 12000)
                throw new InvalidOperationException("이 기사의 요청 범위를 확인할 수 없어요.");

            var settings = AiApi.Load();
            var p = AiApi.Find(settings.Provider);
            if (p == null || p.Id is not ("anthropic" or "gemini" or "openai") ||
                AiApi.UrlFor(settings, p) != p.BaseUrl)
                throw new InvalidOperationException("네 컷은 Claude, Gemini, ChatGPT의 공식 텍스트 API에서 사용할 수 있어요.");
            if (settings.Models == null || !settings.Models.TryGetValue(p.Id, out string name) ||
                string.IsNullOrWhiteSpace(name))
                throw new InvalidOperationException("먼저 AI 설정에서 사용할 모델을 선택해 주세요.");
            string model = name.Trim();
            if (p.Kind == "gemini" && model.StartsWith("models/", StringComparison.Ordinal)) model = model.Substring(7);
            if (!Allowed(p.Kind, model))
                throw new InvalidOperationException("이 모델로는 네 컷의 텍스트 전용 요청과 출력 제한을 확인할 수 없어요.");
            key = AiApi.KeyFor(settings, p, out _);
            if (string.IsNullOrWhiteSpace(key) || key.Any(c => c < '!' || c > '~'))
                throw new InvalidOperationException("AI 설정에서 API 키 연결을 확인해 주세요.");

            var chat = new[] { new { role = "user", content = prompt } };
            int cap = CapFor(p.Kind, model);
            bool thinks = Reasons(p.Kind, model);
            string endpoint;
            object payload;
            switch (p.Kind)
            {
                case "anthropic":
                    endpoint = p.BaseUrl + "/messages";
                    payload = new { model, max_tokens = cap, stream = false, messages = chat };
                    break;
                case "gemini":
                    endpoint = p.BaseUrl + "/models/" + model + ":generateContent";
                    var contents = new[] { new { role = "user", parts = new[] { new { text = prompt } } } };
                    payload = thinks
                        ? new
                        {
                            contents,
                            generationConfig = (object)new
                            {
                                responseMimeType = "application/json", responseModalities = new[] { "TEXT" },
                                candidateCount = 1, maxOutputTokens = cap, thinkingConfig = GeminiThinking(model)
                            }
                        }
                        : new
                        {
                            contents,
                            generationConfig = (object)new
                            {
                                responseMimeType = "application/json", responseModalities = new[] { "TEXT" },
                                candidateCount = 1, maxOutputTokens = cap
                            }
                        };
                    break;
                default:
                    endpoint = p.BaseUrl + "/chat/completions";
                    payload = thinks
                        ? new
                        {
                            model, max_completion_tokens = cap, stream = false, n = 1,
                            reasoning_effort = OpenAiEffort(model),
                            response_format = new { type = "json_object" }, messages = chat
                        }
                        : (object)new
                        {
                            model, max_completion_tokens = cap, stream = false, n = 1,
                            response_format = new { type = "json_object" }, messages = chat
                        };
                    break;
            }

            // Estimate exactly what we send, including framing. This is not a remote tokenizer.
            string body = JsonSerializer.Serialize(payload, new JsonSerializerOptions { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping });
            // Conservative local admission envelope for one plain-text message. No tools, extra
            // history or multimedia. Do not reserve on the optimistic text estimate.
            long reserve = Encoding.UTF8.GetByteCount(body) + 512L + cap;
            string policy = AiUsage.ToonBudget(reserve);
            byte[] binding = JsonSerializer.SerializeToUtf8Bytes(new { engine, p.Id, model, endpoint, key, body, policy, reserve });
            string fingerprint = Convert.ToHexString(SHA256.HashData(binding));
            CryptographicOperations.ZeroMemory(binding);
            return new Plan
            {
                Provider = p.Id, Model = model, Prompt = prompt, Body = body, Endpoint = endpoint,
                Input = AiUsage.Estimate(body), Example = AiUsage.Estimate(Toon4Contract.ExampleReply),
                Reserve = reserve, Policy = policy, Fingerprint = fingerprint, Limit = cap
            };
        }

        private static bool Allowed(string kind, string model)
        {
            if (model.Length > 80 || !Regex.IsMatch(model, @"\A[a-z0-9][a-z0-9.-]+\z") ||
                Regex.IsMatch(model, "image|vision|audio|live|native|music|search|tool|realtime|video|tts|computer|transcrib|agent|robot|embedding|deep-research")) return false;
            return kind switch
            {
                "anthropic" => Regex.IsMatch(model, @"^claude-(?:[0-9]+-)*(?:haiku|sonnet|opus)(?:-[0-9.]+)*(-latest)?$"),
                "gemini" => Regex.IsMatch(model, @"^gemini-[0-9.]+-(?:flash|pro)(?:-lite)?(?:-preview|-latest)?(?:-[0-9]+)*$"),
                "openai" => Regex.IsMatch(model, @"^gpt-(?:4o|4\.1|5(?:\.[0-9]+)?)(?:-mini|-nano)?(?:-\d{4}-\d{2}-\d{2})?$"),
                _ => false
            };
        }

        internal static Result Send(string requestId, Plan plan, int timeoutSeconds,
            Func<HttpRequestMessage, (int status, string body)> mock = null, Func<bool> stillCurrent = null)
        {
            if (plan == null || !Regex.IsMatch(requestId ?? "", @"\A[A-Za-z0-9_-]{1,96}\z"))
                throw new InvalidOperationException("요청을 확인할 수 없어요.");
            Plan fresh = Prepare(AiApi.GetEngine(), plan.Prompt, out string key);
            if (fresh.Fingerprint != plan.Fingerprint)
                throw new InvalidOperationException("모델이나 사용량 설정이 바뀌었어요. 다시 확인해 주세요.");
            var provider = AiApi.Find(fresh.Provider);
            using var request = AiApi.Req(HttpMethod.Post, fresh.Endpoint, provider, key, fresh.Body);
            request.Version = HttpVersion.Version11;
            request.VersionPolicy = HttpVersionPolicy.RequestVersionExact;
            request.Headers.ConnectionClose = true;

            var usage = new Receipt { id = requestId, provider = fresh.Provider, model = fresh.Model };
            const string expired = "경기 상태, 기사 또는 확인 시간이 달라져 전송하지 않았어요.";
            if (stillCurrent != null && !stillCurrent()) return new Result { Error = expired };
            AiUsage.ToonBudget(fresh.Reserve, fresh.Policy, usage);
            // The durable reservation can involve a disk flush. Re-check the match and
            // the original publication after that I/O, before entering the HTTP adapter.
            if (stillCurrent != null && !stillCurrent())
            {
                AiUsage.AbortUnsentToon(requestId);
                return new Result { Error = expired };
            }
            string text = null, error = null;
            try
            {
                // Single adapter boundary. No calls to AiApi.Call, AiEngines.Run, queues or fallback.
                var adapter = mock ?? AiApi.Fake;
                (int status, string body) = adapter == null ? Post(request, timeoutSeconds) : adapter(request);
                usage = Measure(usage, fresh, provider, body, out string answer, out bool complete);
                if (status < 200 || status >= 300) error = $"AI 요청을 마치지 못했어요 (HTTP {status}).";
                else if (!complete || string.IsNullOrWhiteSpace(answer))
                    error = "대본이 비었거나 끝까지 도착하지 않았어요.";
                else text = answer;
            }
            catch (Exception)
            {
                error = "응답을 확인하지 못했어요. 사용량이 생겼을 수 있어요.";
            }
            if (!AiUsage.SettleToon(usage))
                error = "영수증 저장을 마치지 못했어요. 예약량은 유지됩니다.";
            return new Result { Text = error == null ? text : null, Error = error, Usage = usage };
        }

        private static (int status, string body) Post(HttpRequestMessage request, int seconds)
        {
            using var client = new HttpClient(new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false })
            {
                Timeout = TimeSpan.FromSeconds(Math.Clamp(seconds, 10, 180)),
                MaxResponseContentBufferSize = 256 * 1024
            };
            using var response = client.SendAsync(request).GetAwaiter().GetResult();
            return ((int)response.StatusCode, response.Content.ReadAsStringAsync().GetAwaiter().GetResult());
        }

        // Read usage first. A malformed reply, a rejected draft, or a truncated response is still billable.
        private static Receipt Measure(Receipt initial, Plan plan, AiApi.Provider p, string body,
            out string answer, out bool complete)
        {
            answer = null;
            complete = false;
            AiApi.Tokens(p, body, out long input, out long output);
            JsonNode root = null;
            try
            {
                root = JsonNode.Parse(body);
                if (p.Kind == "anthropic" && input >= 0)
                {
                    var u = root?["usage"];
                    // These are disjoint from input_tokens. Ignore the nested cache duration breakdown.
                    long made = (long?)u?["cache_creation_input_tokens"] ?? 0;
                    long read = (long?)u?["cache_read_input_tokens"] ?? 0;
                    input = checked(input + Math.Max(0L, made) + Math.Max(0L, read));
                }
                else if (p.Kind == "gemini" && input >= 0)
                {
                    // AiApi.Tokens already includes thoughts. Prefer the total if present, not total + thoughts.
                    long? total = (long?)root?["usageMetadata"]?["totalTokenCount"];
                    if (total.HasValue && total.Value >= input) output = total.Value - input;
                }
                // OpenAI prompt_tokens/completion_tokens already include cached and reasoning details.
            }
            catch (Exception) { input = output = -1; }
            if (input > 1_000_000_000 || output > 1_000_000_000) input = output = -1;
            try
            {
                if (p.Kind == "anthropic")
                {
                    var content = root?["content"]?.AsArray();
                    if (content?.Count == 1 && (string)content[0]?["type"] == "text")
                    {
                        answer = (string)content[0]?["text"];
                        complete = (string)root?["stop_reason"] == "end_turn";
                    }
                }
                else if (p.Kind == "gemini")
                {
                    var list = root?["candidates"]?.AsArray();
                    if (list?.Count == 1)
                    {
                        var parts = list[0]?["content"]?["parts"]?.AsArray();
                        var visible = parts?.Where(x => (bool?)x?["thought"] != true).ToArray();
                        if (visible?.Length == 1 && visible[0]?["functionCall"] == null)
                        {
                            answer = (string)visible[0]?["text"];
                            complete = (string)list[0]?["finishReason"] == "STOP";
                        }
                    }
                }
                else
                {
                    var list = root?["choices"]?.AsArray();
                    if (list?.Count == 1)
                    {
                        var message = list[0]?["message"];
                        answer = (string)message?["content"];
                        complete = (string)list[0]?["finish_reason"] == "stop" &&
                            message?["tool_calls"] == null && message?["refusal"] == null && message?["function_call"] == null;
                    }
                }
            }
            catch (Exception) { complete = false; }

            bool reported = input >= 0 && output >= 0;
            bool canEstimate = !string.IsNullOrWhiteSpace(answer);
            if (output > plan.Limit) complete = false;
            return new Receipt
            {
                id = initial.id, provider = initial.provider, model = initial.model,
                source = reported ? "reported" : canEstimate ? "estimated" : "unknown",
                input = input >= 0 ? input : canEstimate ? plan.Input : null,
                output = output >= 0 ? output : canEstimate ? AiUsage.Estimate(answer) : null
            };
        }
    }
}
