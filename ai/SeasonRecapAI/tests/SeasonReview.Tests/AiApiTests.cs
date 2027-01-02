using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Text.Json.Nodes;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // v5.19 ⚙️ AI 고르기: each kind of service gets the request it expects, and its answer is read back.
    [Collection("AiApi")]
    public class AiApiTests : IDisposable
    {
        private readonly string _dir = Path.Combine(Path.GetTempPath(), "yagobi-aiapi-" + Guid.NewGuid().ToString("N"));
        private readonly List<(string Url, string Body, Dictionary<string, string> Headers)> _sent = new();

        private readonly List<double> _waits = new();
        public AiApiTests() { AiApi.SettingsPath = Path.Combine(_dir, "ai-api.json"); AiApi.Sleep = (t, c) => _waits.Add(t.TotalSeconds); }
        public void Dispose() { AiApi.Fake = null; AiApi.Sleep = (t, c) => { if (c.WaitHandle.WaitOne(t)) c.ThrowIfCancellationRequested(); }; try { Directory.Delete(_dir, true); } catch (Exception) { } }

        private void Answer(Func<string, (int, string)> reply)
        {
            AiApi.Fake = req =>
            {
                var h = req.Headers.ToDictionary(x => x.Key.ToLowerInvariant(), x => string.Join(",", x.Value));
                string body = req.Content?.ReadAsStringAsync().Result;
                _sent.Add((req.RequestUri.ToString(), body, h));
                return reply(req.RequestUri.ToString());
            };
        }

        [Fact]
        public void Anthropic_SendsMessagesRequest_AndReadsText()
        {
            AiApi.Save("{\"provider\":\"anthropic\",\"key\":\"sk-ant-test-1234567890\",\"model\":\"claude-x\"}");
            Answer(_ => (200, "{\"content\":[{\"type\":\"text\",\"text\":\"안녕\"}],\"stop_reason\":\"end_turn\"}"));
            Assert.Equal("안녕", AiApi.Ask("hi", 30));
            var s = _sent.Single();
            Assert.Equal("https://api.anthropic.com/v1/messages", s.Url);
            Assert.Equal("sk-ant-test-1234567890", s.Headers["x-api-key"]);
            Assert.Equal("2023-06-01", s.Headers["anthropic-version"]);
            var j = JsonNode.Parse(s.Body);
            Assert.Equal("claude-x", (string)j["model"]);
            Assert.Equal("hi", (string)j["messages"][0]["content"]);
        }

        // shot-v1: a pasted screenshot goes in the shape each service wants, and only to an AI that can read it.
        private static readonly byte[] Jpg = new byte[] { 0xFF, 0xD8, 0xFF, 0xE0 }.Concat(new byte[200]).ToArray();

        [Theory]
        [InlineData("anthropic", "claude-x", "{\"content\":[{\"type\":\"text\",\"text\":\"답\"}]}")]
        [InlineData("openai", "gpt-x", "{\"choices\":[{\"message\":{\"content\":\"답\"}}]}")]
        [InlineData("gemini", "gemini-x", "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"답\"}]}}]}")]
        public void Picture_GoesInTheShapeOfTheService(string id, string model, string reply)
        {
            AiApi.Save("{\"provider\":\"" + id + "\",\"key\":\"key-test-1234567890\",\"model\":\"" + model + "\"}");
            Answer(_ => (200, reply));
            Assert.Equal("답", AiApi.Ask("hi", 30, default, Jpg));
            var j = JsonNode.Parse(_sent.Single().Body);
            string data = Convert.ToBase64String(Jpg);
            var c = id == "gemini" ? j["contents"][0]["parts"] : j["messages"][0]["content"];
            if (id == "anthropic") { Assert.Equal(data, (string)c[0]["source"]["data"]); Assert.Equal("image/jpeg", (string)c[0]["source"]["media_type"]); Assert.Equal("hi", (string)c[1]["text"]); }
            else if (id == "gemini") { Assert.Equal(data, (string)c[0]["inline_data"]["data"]); Assert.Equal("hi", (string)c[1]["text"]); }
            else { Assert.Equal("hi", (string)c[0]["text"]); Assert.Equal("data:image/jpeg;base64," + data, (string)c[1]["image_url"]["url"]); }
        }

        [Theory]
        [InlineData("anthropic", "claude-x", true)]
        [InlineData("deepseek", "deepseek-chat", false)]
        [InlineData("deepseek", "deepseek-flash", true)]
        [InlineData("ollama", "llama3.2:3b", false)]
        [InlineData("ollama", "llama3.2-vision", true)]
        [InlineData("ollama", "qwen2.5vl:7b", true)]
        [InlineData("lmstudio", "qwen2.5-vl-7b-instruct", true)]
        [InlineData("lmstudio", null, false)]
        public void Sees_OnlyModelsThatReadPictures(string id, string model, bool sees) => Assert.Equal(sees, AiApi.Sees(AiApi.Find(id), model));

        [Fact]
        public void Picture_OnlyJpegOrPng_AndToolArguments()
        {
            Assert.NotNull(AiEngines.Picture(Convert.ToBase64String(Jpg)));
            Assert.Null(AiEngines.Picture("not base64!"));
            Assert.Null(AiEngines.Picture(Convert.ToBase64String(new byte[300])));
            Assert.Null(AiEngines.Picture(new string('A', 1500 * 1024)));
            Assert.StartsWith("exec --image \"shot_1.jpg\" --skip-git-repo-check ", AiEngines.ToolArgs("codex", "o.txt", "shot_1.jpg"));
            Assert.StartsWith("exec --skip-git-repo-check ", AiEngines.ToolArgs("codex", "o.txt", null));
            string a = AiEngines.ToolArgs("codex", "o.txt", null); Assert.Contains("features.computer_use=false", a); Assert.Contains("features.plugins=false", a); Assert.Contains(" -c notify=[] ", a); Assert.Contains("features.shell_tool=false", a); Assert.EndsWith("-o \"o.txt\" -", a);
            Assert.Equal(" -c mcp_servers.foo.enabled=false -c mcp_servers.a-b.enabled=false", AiEngines.Servers("model=\"x\"\n[mcp_servers.foo]\ncommand=\"x\"\n[mcp_servers.foo.env]\nA=\"1\"\n [mcp_servers.a-b]\n")); Assert.Equal("", AiEngines.Servers(null));
            Assert.Equal("-p --output-format text", AiEngines.ToolArgs("claude", "o.txt", null));
            Assert.Equal("-p --output-format text --allowedTools Read", AiEngines.ToolArgs("claude", "o.txt", "shot_1.jpg"));
            Assert.Contains("@shot_1.jpg", AiEngines.ToolArgs("gemini", "o.txt", "shot_1.jpg"));
        }

        [Fact]
        public void Gemini_UsesGenerateContent_AndSkipsThoughts()
        {
            AiApi.Save("{\"provider\":\"gemini\",\"key\":\"AIzaTEST0000\",\"model\":\"gemini-9-flash\"}");
            Answer(_ => (200, "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"생각\",\"thought\":true},{\"text\":\"답\"}]},\"finishReason\":\"STOP\"}]}"));
            Assert.Equal("답", AiApi.Ask("hi", 30));
            Assert.Equal("https://generativelanguage.googleapis.com/v1beta/models/gemini-9-flash:generateContent", _sent[0].Url);
            Assert.Equal("AIzaTEST0000", _sent[0].Headers["x-goog-api-key"]);
        }

        [Fact]
        public void Gemini_Busy503_IsSentAgain_AndThenAnswers()
        {
            AiApi.Save("{\"provider\":\"gemini\",\"key\":\"AIzaTEST0000\",\"model\":\"gemini-9-flash\"}");
            int n = 0;
            Answer(_ => ++n < 3 ? (503, "{\"error\":{\"code\":503,\"message\":\"The model is overloaded. Please try again later.\",\"status\":\"UNAVAILABLE\"}}")
                                : (200, "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"답\"}]},\"finishReason\":\"STOP\"}]}"));
            Assert.Equal("답", AiApi.Ask("hi", 120));
            Assert.Equal(3, _sent.Count);
            Assert.Equal(2, _waits.Count);
        }

        [Fact]
        public void Gemini_MinuteLimit_UsesRetryHint_ThenSaysWhatItIs()
        {
            AiApi.Save("{\"provider\":\"gemini\",\"key\":\"AIzaTEST0000\",\"model\":\"gemini-9-flash\"}");
            Answer(_ => (429, "{\"error\":{\"code\":429,\"message\":\"You exceeded your current quota\",\"status\":\"RESOURCE_EXHAUSTED\",\"details\":[{\"@type\":\"type.googleapis.com/google.rpc.QuotaFailure\",\"violations\":[{\"quotaId\":\"GenerateRequestsPerMinutePerProjectPerModel-FreeTier\"}]},{\"@type\":\"type.googleapis.com/google.rpc.RetryInfo\",\"retryDelay\":\"12s\"}]}}"));
            var e = Assert.ThrowsAny<Exception>(() => AiApi.Ask("hi", 120));
            Assert.Contains("분당", e.Message);
            Assert.Equal(3, _sent.Count);
            Assert.Equal(13, _waits[0]);
        }

        [Fact]
        public void Gemini_DailyLimit_IsNotRetried()
        {
            AiApi.Save("{\"provider\":\"gemini\",\"key\":\"AIzaTEST0000\",\"model\":\"gemini-9-flash\"}");
            Answer(_ => (429, "{\"error\":{\"code\":429,\"message\":\"Quota exceeded\",\"details\":[{\"violations\":[{\"quotaId\":\"GenerateRequestsPerDayPerProjectPerModel-FreeTier\"}]}]}}"));
            var e = Assert.ThrowsAny<Exception>(() => AiApi.Ask("hi", 120));
            Assert.Contains("하루", e.Message);
            Assert.Single(_sent);
            Assert.Empty(_waits);
        }

        [Fact]
        public void LocalAiNotRunning_SaysWhichOneAndWhatToDo()
        {
            AiApi.Save("{\"provider\":\"lmstudio\",\"engine\":\"api\",\"model\":\"m1\"}");
            Answer(_ => throw new InvalidOperationException("network error (연결 실패): refused (localhost:1234)"));
            var e = Assert.Throws<InvalidOperationException>(() => AiApi.Ask("hi", 30));
            Assert.Contains("LM Studio(localhost:1234)가 꺼져 있어요", e.Message);
            Assert.StartsWith("network error", e.Message);
        }

        [Fact]
        public void Ollama_NeedsNoKey_AndPicksFirstModel_ThenRemembersIt()
        {
            AiApi.Save("{\"provider\":\"ollama\",\"engine\":\"api\"}");
            Assert.True(AiApi.Ready());
            Answer(u => u.EndsWith("/models") ? (200, "{\"data\":[{\"id\":\"qwen3:8b\"},{\"id\":\"nomic-embed-text\"}]}")
                : (200, "{\"choices\":[{\"message\":{\"content\":\"<think>음</think>좋아요\"},\"finish_reason\":\"stop\"}]}"));
            Assert.Equal("좋아요", AiApi.Ask("hi", 30));
            Assert.Equal("http://localhost:11434/v1/chat/completions", _sent[1].Url);
            Assert.False(_sent[1].Headers.ContainsKey("authorization"));
            Assert.Equal("qwen3:8b", (string)JsonNode.Parse(_sent[1].Body)["model"]);
            Assert.Contains("qwen3:8b", AiApi.SetupJson());
        }

        [Fact]
        public void Errors_ComeBackWithTheCodeTheHelpWindowKnows()
        {
            AiApi.Save("{\"provider\":\"openai\",\"key\":\"sk-proj-abcdefgh1234\",\"model\":\"gpt-x\"}");
            Answer(_ => (429, "{\"error\":{\"message\":\"You exceeded your current quota\"}}"));
            var e = Assert.ThrowsAny<Exception>(() => AiApi.Ask("hi", 30));
            Assert.Contains("429", e.Message);
            Assert.Contains("quota", e.Message);
            Assert.Equal("Bearer sk-proj-abcdefgh1234", _sent[0].Headers["authorization"]);
        }

        [Fact]
        public void Setup_NeverShowsTheWholeKey()
        {
            AiApi.Save("{\"provider\":\"xai\",\"key\":\"xai-SECRETSECRET9876\"}");
            string json = AiApi.SetupJson();
            Assert.DoesNotContain("SECRETSECRET", json);
            Assert.Contains("9876", json);
            AiApi.Save("{\"for\":\"xai\",\"clearKey\":true}");
            Assert.DoesNotContain("9876", AiApi.SetupJson());
        }

        [Fact]
        public void PickModel_PrefersSonnetFlashAndCurrentGpt()
        {
            var a = AiApi.Find("anthropic"); var g = AiApi.Find("gemini"); var o = AiApi.Find("openai");
            Assert.Equal("claude-sonnet-9", AiApi.PickModel(a, new() { new() { Id = "claude-top-9" }, new() { Id = "claude-sonnet-9" }, new() { Id = "claude-sonnet-8" } }));
            Assert.Equal("gemini-3.5-flash", AiApi.PickModel(g, new() { new() { Id = "gemini-2.5-flash" }, new() { Id = "gemini-3.5-flash" }, new() { Id = "gemini-3.5-pro" }, new() { Id = "text-embedding-004" } }));
            Assert.Equal("gpt-9", AiApi.PickModel(o, new() { new() { Id = "gpt-8", Created = 1 }, new() { Id = "gpt-9", Created = 3 }, new() { Id = "gpt-9-audio-preview", Created = 4 }, new() { Id = "text-embedding-3", Created = 5 } }));
        }

        [Fact]
        public void Test_ReportsWhatTheAiSaid()
        {
            AiApi.Save("{\"provider\":\"deepseek\",\"model\":\"deepseek-chat\"}");
            Answer(_ => (200, "{\"choices\":[{\"message\":{\"content\":\"감독님 화이팅!\"}}]}"));
            var j = JsonNode.Parse(AiApi.TestJson("{\"provider\":\"deepseek\",\"key\":\"sk-typed-not-saved\"}"));
            Assert.True((bool)j["ok"]);
            Assert.Equal("감독님 화이팅!", (string)j["said"]);
            Assert.Equal("Bearer sk-typed-not-saved", _sent[0].Headers["authorization"]);
        }
    }
}
