using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net.Http;
using System.Text.Json;
using System.Threading.Tasks;

namespace SeasonReview
{
    /// <summary>
    /// One-click update from Yagobi: downloads this edition's release from GitHub, puts the new
    /// dashboard page in place at once, and starts the edition's own installer, which waits until
    /// FM27 is closed (the mod's files are in use while the game runs) and then installs as usual.
    /// Runs in the background; a failure only shows in the dashboard and the log.
    /// </summary>
    internal static class UpdateInstaller
    {
        private static readonly object Gate = new();
        private static string _state = "idle", _message;
        private static int _progress;

        private static bool AiEdition => Plugin.Guid.EndsWith(".ai", StringComparison.Ordinal);

        /// <summary>The update dialog's data, as JSON.</summary>
        public static string StatusJson()
        {
            lock (Gate)
            {
                var status = new
                {
                    current = Plugin.Version,
                    latest = UpdateNotice.Available,
                    available = UpdateNotice.Available != null,
                    notes = UpdateNotice.Notes,
                    size = UpdateNotice.AssetSize,
                    page = UpdateNotice.Page,
                    state = _state,
                    progress = _progress,
                    message = _message,
                    checking = UpdateNotice.Checking,
                    checkedAt = UpdateNotice.CheckedAt == DateTime.MinValue ? null : UpdateNotice.CheckedAt.ToString("o", System.Globalization.CultureInfo.InvariantCulture),
                    checkError = UpdateNotice.Error,
                    edition = AiEdition ? "AI판" : "기본판",
                };
                return JsonSerializer.Serialize(status, new JsonSerializerOptions
                {
                    Encoder = System.Text.Encodings.Web.JavaScriptEncoder.Create(System.Text.Unicode.UnicodeRanges.All),
                });
            }
        }

        public static void Start()
        {
            lock (Gate)
            {
                if (_state is "downloading" or "preparing" or "waiting") return;
                _state = "downloading";
                _progress = 0;
                _message = null;
            }
            Task.Run(async () =>
            {
                try { await Run(); }
                catch (Exception e) { Set("error", 0, "업데이트를 받지 못했어요: " + e.Message); }
            });
        }

        private static void Set(string state, int progress, string message)
        {
            lock (Gate)
            {
                _state = state;
                _progress = progress;
                _message = message;
            }
        }

        private static async Task Run()
        {
            try
            {
                if (UpdateNotice.AssetUrl == null) await UpdateNotice.CheckNow();
                string version = UpdateNotice.Available, url = UpdateNotice.AssetUrl;
                if (version == null) { Set("idle", 0, "이미 최신 버전이에요."); return; }
                if (url == null) { Set("error", 0, "내려받을 파일을 찾지 못했어요. 다운로드 페이지에서 직접 받아 주세요."); return; }

                // A fresh folder each time: an earlier installer window may still be open on the last one.
                string parent = Path.Combine(BepInEx.Paths.BepInExRootPath, "Yagobi-update");
                if (Directory.Exists(parent))
                    foreach (var old in Directory.GetDirectories(parent))
                        try { Directory.Delete(old, true); } catch { /* still in use: left for next time */ }
                string work = Path.Combine(parent, version + "-" + DateTime.Now.ToString("HHmmss"));
                Directory.CreateDirectory(work);
                string zip = Path.Combine(work, "update.zip");

                using (var http = new HttpClient { Timeout = TimeSpan.FromMinutes(10) })
                {
                    http.DefaultRequestHeaders.UserAgent.ParseAdd("FM27-Season-Recap-KR/" + Plugin.Version);
                    using var response = await http.GetAsync(url, HttpCompletionOption.ResponseHeadersRead);
                    response.EnsureSuccessStatusCode();
                    long total = response.Content.Headers.ContentLength ?? UpdateNotice.AssetSize;
                    using var source = await response.Content.ReadAsStreamAsync();
                    using var target = File.Create(zip);
                    var buffer = new byte[81920];
                    long done = 0;
                    int read;
                    while ((read = await source.ReadAsync(buffer, 0, buffer.Length)) > 0)
                    {
                        await target.WriteAsync(buffer, 0, read);
                        done += read;
                        if (total > 0) Set("downloading", (int)Math.Min(99, done * 100 / total), null);
                    }
                }

                Set("preparing", 100, null);
                string unpacked = Path.Combine(work, "files");
                ZipFile.ExtractToDirectory(zip, unpacked);
                string edition = AiEdition ? "SeasonRecapAI" : "SeasonRecap";
                string script = Path.Combine(unpacked, edition, "install.ps1");
                if (!File.Exists(script)) script = Directory.GetFiles(unpacked, "install.ps1", SearchOption.AllDirectories).FirstOrDefault();
                if (script == null) { Set("error", 0, "받은 파일에 설치 프로그램이 없어요. 다운로드 페이지에서 직접 받아 주세요."); return; }

                // The dashboard page is not in use by the game: it changes right away.
                try
                {
                    string newLive = Path.Combine(Path.GetDirectoryName(script) ?? unpacked, "live");
                    string pluginFolder = Path.GetDirectoryName(typeof(Plugin).Assembly.Location);
                    if (Directory.Exists(newLive) && pluginFolder != null)
                    {
                        string liveTarget = Path.Combine(pluginFolder, "live");
                        Directory.CreateDirectory(liveTarget);
                        foreach (var file in Directory.GetFiles(newLive)) File.Copy(file, Path.Combine(liveTarget, Path.GetFileName(file)), true);
                    }
                }
                catch (Exception e) { Plugin.L.LogInfo("Yagobi page not updated yet: " + e.Message); }

                // The installer waits for FM27 to close, then builds and copies the mod as usual.
                string shell = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), "WindowsPowerShell", "v1.0", "powershell.exe");
                if (!File.Exists(shell)) shell = "powershell.exe";
                // The window closes by itself a few seconds after a good install (left open, Steam kept
                // showing FM27 as "stopping"); after a failure it waits for Enter so the error can be read.
                static string Quote(string text) => "'" + text.Replace("'", "''") + "'";
                string command = "& " + Quote(script) + " -GameDir " + Quote(BepInEx.Paths.GameRootPath.TrimEnd('\\', '/'))
                    + "; if ($LASTEXITCODE -ne 0) { [void](Read-Host '창을 닫으려면 Enter를 누르세요') }"
                    + " else { Write-Host '이 창은 5초 뒤에 저절로 닫혀요.'; Start-Sleep -Seconds 5 }";
                var start = new ProcessStartInfo(shell, "-NoProfile -STA -ExecutionPolicy Bypass -Command \"" + command + "\"")
                {
                    UseShellExecute = true,
                    WorkingDirectory = Path.GetDirectoryName(script) ?? unpacked,
                };
                Process.Start(start);
                Set("waiting", 100, null);
                Plugin.L.LogInfo("Update " + version + " downloaded; the installer finishes when FM27 is closed.");
            }
            catch (Exception e)
            {
                Set("error", 0, "업데이트를 받지 못했어요: " + e.Message);
                Plugin.L.LogWarning("Update download failed: " + e.Message);
            }
        }
    }
}
