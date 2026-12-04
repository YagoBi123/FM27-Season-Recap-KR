using System;
using System.IO;
using System.Text.Json.Nodes;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>v5.22 (GitHub #2 + jacob): story notes, the tools' model, token use and limits.</summary>
    [Collection("AiApi")]
    public class AiNotesUsageTests : IDisposable
    {
        private readonly string _dir = Path.Combine(Path.GetTempPath(), "yagobi-ai-" + Guid.NewGuid().ToString("N"));
        private readonly string _notes = AiNotes.NotesPath, _usage = AiUsage.UsagePath, _api = AiApi.SettingsPath;

        public AiNotesUsageTests()
        {
            Directory.CreateDirectory(_dir);
            AiNotes.NotesPath = Path.Combine(_dir, "ai-notes.json");
            AiUsage.UsagePath = Path.Combine(_dir, "ai-usage.json");
            AiApi.SettingsPath = Path.Combine(_dir, "ai-api.json");
        }

        public void Dispose()
        {
            AiNotes.NotesPath = _notes; AiUsage.UsagePath = _usage; AiApi.SettingsPath = _api; AiUsage.Now = () => DateTime.Now;
            try { Directory.Delete(_dir, true); } catch (Exception) { }
        }

        [Fact]
        public void Notes_GoIntoTheRequest_WithTheConfigExtra()
        {
            Assert.Equal("", AiNotes.Block(null, "추가 요청"));
            AiNotes.Save("{\"world\":\"구단주는 팬 출신이다\",\"players\":[{\"name\":\"김민수\",\"note\":\"감독의 아들이다\"},{\"name\":\"\",\"note\":\"x\"}]}");
            string block = AiNotes.Block("반말로", "추가 요청");
            Assert.Contains("[추가 요청]\n반말로", block);
            Assert.Contains("구단주는 팬 출신이다", block);
            Assert.Contains("- 김민수: 감독의 아들이다", block);
            Assert.Single(JsonNode.Parse(AiNotes.Json())!["players"]!.AsArray());
        }

        [Fact]
        public void ToolModel_IsSavedAndOnlyPlainNamesPass()
        {
            AiApi.Save("{\"for\":\"cli-codex\",\"model\":\"gpt-5-codex\"}");
            Assert.Equal("gpt-5-codex", AiApi.CliModel("codex"));
            Assert.Contains("error", AiApi.Save("{\"for\":\"cli-codex\",\"model\":\"x; rm -rf\"}"));
            Assert.Equal("gpt-5-codex", AiApi.CliModel("codex"));
            AiApi.Save("{\"for\":\"cli-codex\",\"model\":\"\"}");
            Assert.Null(AiApi.CliModel("codex"));
        }

        [Fact]
        public void Usage_IsCounted_AndTheDayLimitStopsTheNextRequest()
        {
            AiUsage.Now = () => new DateTime(2026, 12, 3, 20, 0, 0);
            AiUsage.Record("Claude", 1000, 500, null, null);
            AiUsage.Record("Codex", -1, -1, "가나다라마바", "abcdefgh");
            var j = JsonNode.Parse(AiUsage.Json())!;
            Assert.Equal(2, (int)j["today"]!["req"]!);
            Assert.Equal(1500 + 4 + 2, (long)j["today"]!["tok"]!);
            Assert.True((bool)j["today"]!["est"]!);
            AiUsage.Check();
            AiUsage.Save("{\"dayLimit\":1000,\"mode\":\"save\",\"priceIn\":3,\"priceOut\":15}");
            Assert.Throws<InvalidOperationException>(() => AiUsage.Check());
            Assert.Contains("[분량]", AiUsage.ModeLine());
            Assert.Equal(0.0105, (double)JsonNode.Parse(AiUsage.Json())!["today"]!["cost"]!, 4);
            AiUsage.Now = () => new DateTime(2026, 12, 4, 9, 0, 0);
            AiUsage.Check(); // a new day starts again
        }
    }
}
