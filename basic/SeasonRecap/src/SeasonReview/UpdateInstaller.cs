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
        private static bool _auto;

        /// <summary>recap-only-v1: idle / downloading / preparing / waiting (installs when FM27 closes) / error.</summary>
        internal static string State { get { lock (Gate) return _state; } }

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
                    edition = AiEdition ? "AI판" : Plugin.RecapOff ? "오버레이만" : Plugin.Overlays ? "결산 + 오버레이" : Plugin.RecapOnly ? "결산만" : "기본판",
                };
                return JsonSerializer.Serialize(status, new JsonSerializerOptions
                {
                    Encoder = System.Text.Encodings.Web.JavaScriptEncoder.Create(System.Text.Unicode.UnicodeRanges.All),
                });
            }
        }

        public static void Start(bool auto = false)
        {
            lock (Gate)
            {
                if (_state is "downloading" or "preparing" or "waiting") return;
                _auto = auto;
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

        /// <summary>
        /// Opens a file through Explorer so the new process belongs to the Windows shell, not to the game
        /// (and so not to Steam's view of FM27). False when Explorer could not be started.
        /// </summary>
        internal static bool LaunchOutside(string file, string folder = null)
        {
            try
            {
                string explorer = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows), "explorer.exe");
                if (!File.Exists(explorer)) explorer = "explorer.exe";
                Process.Start(new ProcessStartInfo(explorer, "\"" + file + "\"") { UseShellExecute = false, WorkingDirectory = folder ?? Path.GetDirectoryName(file) ?? "" });
                return true;
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning("Could not start through Explorer: " + e.Message);
                return false;
            }
        }

        /// <summary>
        /// Starts a program with arguments outside the game: a one-line .cmd (ASCII only, so the console code
        /// page cannot garble it; known folders are written as environment variables) is opened through
        /// Explorer. False when that is not possible, so the caller can start it directly instead.
        /// </summary>
        internal static bool RunOutside(string exe, string args, string name)
        {
            try
            {
                string line = "start \"\" \"" + AsVariables(exe) + "\" " + (args ?? "");
                foreach (char c in line) if (c > 126) return false;
                string folder = Path.Combine(BepInEx.Paths.BepInExRootPath, "cache");
                Directory.CreateDirectory(folder);
                string cmd = Path.Combine(folder, name + ".cmd");
                File.WriteAllText(cmd, "@echo off\r\n" + line + "\r\n", System.Text.Encoding.ASCII);
                return LaunchOutside(cmd, folder);
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning("Could not start " + Path.GetFileName(exe) + " outside the game: " + e.Message);
                return false;
            }
        }

        /// <summary>A path with the Windows, Program Files and local app data folders as %variables%.</summary>
        private static string AsVariables(string path)
        {
            var folders = new[]
            {
                (Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "%ProgramFiles(x86)%"),
                (Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "%ProgramFiles%"),
                (Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "%LOCALAPPDATA%"),
                (Environment.GetFolderPath(Environment.SpecialFolder.Windows), "%SystemRoot%"),
            };
            foreach (var (folder, variable) in folders)
                if (!string.IsNullOrEmpty(folder) && path.StartsWith(folder.TrimEnd('\\') + "\\", StringComparison.OrdinalIgnoreCase))
                    return variable + path.Substring(folder.TrimEnd('\\').Length);
            return path;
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

                // The dashboard page is not in use by the game: it changes right away (결산만 has no dashboard).
                if (!Plugin.RecapOnly) try
                {
                    string newLive = Path.Combine(Path.GetDirectoryName(script) ?? unpacked, "live");
                    string pluginFolder = Path.GetDirectoryName(typeof(Plugin).Assembly.Location);
                    if (Directory.Exists(newLive) && pluginFolder != null)
                    {
                        string liveTarget = Path.Combine(pluginFolder, "live");
                        Directory.CreateDirectory(liveTarget);
                        foreach (var file in Directory.GetFiles(newLive))
                        {
                            string name = Path.GetFileName(file), to = Path.Combine(liveTarget, name);
                            // own-live-v1 (PC 12-24): these two ship empty and are filled on the PC (rating formula, moved records)
                            if (name is "mod-ystatcfg.js" or "mod-unpark.js" && File.Exists(to)) continue;
                            File.Copy(file, to, true);
                        }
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
                // recap-only-v1: the 결산만 install has no Yagobi window to explain an open console, so its
                // installer runs hidden, asks nothing (-Quiet -RecapOnly on) and writes its output to update-log.txt
                // beside it. A failed install is tried again at the next check (the old version keeps working).
                bool hidden = Plugin.RecapOnly && !AiEdition;
                if (hidden)
                    command = "& " + Quote(script) + " -GameDir " + Quote(BepInEx.Paths.GameRootPath.TrimEnd('\\', '/'))
                        + " -Quiet -RecapOnly on *> " + Quote(Path.Combine(work, "update-log.txt"));
                // Started through Explorer, not as a child of the game: Steam counts every process the game
                // starts as part of FM27, so an installer (or the build tools it runs) started from here kept
                // FM27 "running" in Steam after the game was closed. The command goes in a small script (UTF-8
                // with BOM, as Windows PowerShell expects), and a .cmd opened by Explorer runs it outside the game.
                string wrapper = Path.Combine(work, "Yagobi-update.ps1");
                File.WriteAllText(wrapper, command + "\r\n", new System.Text.UTF8Encoding(true));
                // The .cmd holds only ASCII (a Korean folder name would be garbled by the console code page):
                // it finds the script beside itself with %~dp0.
                string launcher = Path.Combine(work, "Yagobi-update.cmd");
                File.WriteAllText(launcher, hidden
                    ? "@echo off\r\ncd /d \"%~dp0\"\r\nstart \"\" /min \"" + AsVariables(shell) + "\" -NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File \"%~dp0Yagobi-update.ps1\"\r\n"
                    : "@echo off\r\ncd /d \"%~dp0\"\r\n\"" + AsVariables(shell) + "\" -NoProfile -STA -ExecutionPolicy Bypass -File \"%~dp0Yagobi-update.ps1\"\r\n",
                    System.Text.Encoding.ASCII);
                if (!LaunchOutside(launcher, Path.GetDirectoryName(script) ?? unpacked))
                {
                    Process.Start(new ProcessStartInfo(shell, "-NoProfile -STA -ExecutionPolicy Bypass -Command \"" + command + "\"")
                    {
                        UseShellExecute = true,
                        WindowStyle = hidden ? ProcessWindowStyle.Hidden : ProcessWindowStyle.Normal,
                        WorkingDirectory = Path.GetDirectoryName(script) ?? unpacked,
                    });
                }
                Set("waiting", 100, null);
                Plugin.L.LogInfo("Update " + version + " downloaded" + (_auto ? " by itself (결산만)" : "") + "; the installer finishes when FM27 is closed.");
            }
            catch (Exception e)
            {
                Set("error", 0, "업데이트를 받지 못했어요: " + e.Message);
                Plugin.L.LogWarning("Update download failed: " + e.Message);
            }
        }
    }
}
