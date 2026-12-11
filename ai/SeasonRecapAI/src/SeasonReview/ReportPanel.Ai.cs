using System;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // AI edition: the "✨ AI writing" button of the panel. With an AI tool installed (Claude Code,
    // Codex CLI or Gemini CLI, signed in with the person's own account) it asks the tool in the
    // background; without one it copies the request to the clipboard and, on the next press,
    // reads the answer the person copied from their AI chat.
    internal sealed partial class ReportPanel
    {
        private Task<AiResult> _aiTask;
        private ReportDocument _aiDocument;
        private Button _aiButton;
        private bool _aiAwaitPaste;

        private Button AiButton(ReportDocument document)
        {
            var strings = Plugin.LoadStrings();
            Button button = null;
            string label = _aiTask != null && _aiDocument == document
                ? strings.Format("ai.panel.running", ("engine", "AI"))
                : document.AiApplied
                    ? strings.Get("ai.panel.rewrite") + (string.IsNullOrEmpty(document.AiWrittenAt) ? "" : " (" + document.AiWrittenAt + ")")
                    : strings.Get("ai.panel.button");
            button = MakeButton(label, TabBg, () =>
            {
                try { StartAi(document, button); }
                catch (Exception e)
                {
                    Plugin.L.LogWarning("AI writing: " + e.Message);
                    Try(() => button.text = ReportPanel.NoEmoji(Plugin.LoadStrings().Get("ai.panel.failed")));
                }
            });
            if (_aiTask != null && _aiDocument == document) _aiButton = button;
            return button;
        }

        private void StartAi(ReportDocument document, Button button)
        {
            if (_aiTask != null) return;
            var strings = Plugin.LoadStrings();
            _aiButton = button;
            AiEdition.ExtraRequest = Plugin.AiExtraRequest?.Value;
            // An answer kept earlier (e.g. written at the season end) is shown first, without asking again.
            if (!document.AiApplied && AiEdition.LoadCached(document) is { } kept)
            {
                AiEdition.Apply(document, strings, kept);
                RefreshAfterAi(document);
                return;
            }
            string configured = Plugin.AiEngine?.Value ?? "auto";
            if (string.Equals(configured.Trim(), "off", StringComparison.OrdinalIgnoreCase)) return;
            string engine = AiEngines.Pick(configured);
            if (engine != null)
            {
                string prompt = AiEdition.Prompt(document, strings);
                string cache = AiEdition.CachePath(document);
                int timeout = Plugin.AiTimeoutSeconds?.Value ?? 300;
                _aiDocument = document;
                button.text = ReportPanel.NoEmoji(strings.Format("ai.panel.running", ("engine", AiEdition.EngineLabel(engine))));
                Plugin.L.LogInfo($"AI writing: asking {engine} (up to {timeout} s).");
                string gameDate = document.GameDateText;
                bool final = document.Banner != null && document.Banner == strings.Get("banner.final");
                Trail.Mark("ai start " + engine);
                _aiTask = Task.Run(() => AiEngines.Ask(prompt, engine, timeout, cache, final, gameDate));
                return;
            }

            // No AI tool on this PC: copy the request, then read the pasted answer on the next press.
            if (!_aiAwaitPaste)
            {
                string prompt = AiEdition.Prompt(document, strings);
                try { AiEdition.SavePrompt(document, prompt); } catch (Exception) { }
                bool copied = AiClipboard.Set(prompt);
                _aiAwaitPaste = copied;
                button.text = ReportPanel.NoEmoji(strings.Get(copied ? "ai.panel.copied" : "ai.panel.failed"));
                return;
            }
            var result = AiEdition.Parse(AiClipboard.Get(), "manual");
            if (result == null)
            {
                button.text = ReportPanel.NoEmoji(strings.Get("ai.panel.badpaste"));
                return;
            }
            _aiAwaitPaste = false;
            result.GameDate = document.GameDateText;
            try { AiEdition.Save(document, result); } catch (Exception e) { Plugin.L.LogWarning("AI answer not kept: " + e.Message); }
            AiEdition.Apply(document, strings, result);
            RefreshAfterAi(document);
        }

        /// <summary>Called every frame: puts a finished background answer into the open panel.</summary>
        private void TickAi()
        {
            if (_aiTask == null || !_aiTask.IsCompleted) return;
            var task = _aiTask;
            var document = _aiDocument;
            _aiTask = null;
            _aiDocument = null;
            var strings = Plugin.LoadStrings();
            Trail.Mark("ai done " + task.Status);
            if (task.IsFaulted || task.IsCanceled || task.Result == null)
            {
                Plugin.L.LogWarning("AI writing failed: " + (task.Exception?.GetBaseException().Message ?? "no answer"));
                if (_aiButton != null) Try(() => _aiButton.text = ReportPanel.NoEmoji(strings.Get("ai.panel.failed")));
                return;
            }
            Plugin.L.LogInfo("AI writing: answer kept and shown.");
            try
            {
                AiEdition.Apply(document, strings, task.Result);
                Trail.Mark("ai applied");
                if (_open && _model?.Document == document) Guarded("ai", () => RefreshAfterAi(document));
                Trail.Mark("ai shown");
            }
            catch (Exception e) { Plugin.L.LogWarning("AI answer could not be shown: " + e.Message); }
        }

        private void RefreshAfterAi(ReportDocument document)
        {
            var strings = Plugin.LoadStrings();
            int page = _pageIndex;
            Render(PanelModelBuilder.Build(document, strings), page);
            if (_aiButton != null) Try(() => _aiButton.text = ReportPanel.NoEmoji(strings.Get("ai.panel.done") + (string.IsNullOrEmpty(document.AiWrittenAt) ? "" : " (" + document.AiWrittenAt + ")")));
        }
    }

    /// <summary>The Windows clipboard through PowerShell (UTF-8 both ways), for the copy-and-paste AI mode.</summary>
    internal static class AiClipboard
    {
        public static bool Set(string text)
        {
            try
            {
                var file = Path.Combine(Path.GetTempPath(), "SeasonRecapAI", "request.txt");
                Directory.CreateDirectory(Path.GetDirectoryName(file));
                File.WriteAllText(file, text ?? "", new UTF8Encoding(false));
                var output = RunPowerShell("Get-Content -Raw -Encoding UTF8 -LiteralPath '" + file.Replace("'", "''") + "' | Set-Clipboard");
                return output != null;
            }
            catch (Exception) { return false; }
        }

        public static string Get()
        {
            try { return RunPowerShell("[Console]::OutputEncoding = [Text.Encoding]::UTF8; Get-Clipboard -Raw"); }
            catch (Exception) { return null; }
        }

        private static string RunPowerShell(string command)
        {
            var start = new ProcessStartInfo
            {
                FileName = Path.Combine(Environment.SystemDirectory, "WindowsPowerShell", "v1.0", "powershell.exe"),
                Arguments = "-NoProfile -NonInteractive -STA -Command \"" + command.Replace("\"", "\\\"") + "\"",
                UseShellExecute = false,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                CreateNoWindow = true,
                StandardOutputEncoding = Encoding.UTF8,
            };
            using var process = Process.Start(start);
            if (process == null) return null;
            string output = process.StandardOutput.ReadToEnd();
            process.WaitForExit(10000);
            return process.ExitCode == 0 ? output : null;
        }
    }
}
