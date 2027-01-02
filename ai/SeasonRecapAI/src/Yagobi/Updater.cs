using System;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace Yagobi
{
    /// <summary>What the update check found. Error is null when the check went through.</summary>
    internal sealed class UpdateInfo
    {
        public string GameDir;
        public string Edition;
        public string Installed;
        public string Latest;
        public string ZipUrl;
        public string Error;
        public bool Newer;
        // auto-update-v1: the release's setup program (Yagobi-Setup-vX.exe), which can update everything without a window
        public string SetupUrl, SetupName, SetupSha256;
        public long SetupSize;
        public bool TestBuild;   // test-build-v1: a PC test kit carries test-build.txt next to the mod DLL → no update notices

        public string EditionKo { get { return Edition == "AI" ? "AI판" : "기본판"; } }
    }

    /// <summary>
    /// Updating while FM27 is closed. The mod inside the game can only check for updates while the game
    /// runs and can only install them after it closes; from the waiting screen Yagobi does both itself:
    /// it reads the installed edition and version from the game folder, asks GitHub for the newest release,
    /// downloads that edition's zip and starts the edition's own installer (the same one the mod starts).
    /// Uses only what .NET Framework 4.8 has built in (no extra references).
    /// </summary>
    internal static class Updater
    {
        private const string Repository = "YagoBi123/FM27-Season-Recap-KR";
        public const string ReleasePage = "https://github.com/" + Repository + "/releases/latest";

        private static readonly Regex Asset = new Regex(
            @"""browser_download_url""\s*:\s*""(https://[^""]+-(AI|Basic)-v(\d+(?:\.\d+){1,3})\.zip)""",
            RegexOptions.IgnoreCase);

        /// <summary>The FM27 folder the installer remembered, or null.</summary>
        public static string GameDir()
        {
            try
            {
                string file = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SeasonRecapKR", "gamedir.txt");
                if (!File.Exists(file)) return null;
                string folder = File.ReadAllText(file, Encoding.UTF8).Trim().Trim('﻿').Trim();
                return folder.Length > 0 && Directory.Exists(folder) ? folder : null;
            }
            catch (Exception) { return null; }
        }

        /// <summary>Which edition is installed in the game folder, and its version ("5.8.10").</summary>
        internal static bool TestBuildDll;

        /// <summary>name-v1: our plugin folders, AI판 first; the last two are the names from before "MOTTA Season Recap KR", a mod of its own,
        /// turned out to use SeasonRecapKR as well. Same lists in Yagobi-Setup (Game.OurPluginFolders) and install.ps1.</summary>
        internal static readonly string[] ModFolders = { "YagobiRecapAI", "YagobiRecap", "SeasonRecapAI", "SeasonRecapKR" };
        internal static bool IsAi(string folder) { return folder != null && folder.TrimEnd('\\', '/').EndsWith("AI", StringComparison.OrdinalIgnoreCase); }

        /// <summary>The folder of the installed mod (plugins\X with X.dll in it, and that X.dll ours), or null.</summary>
        internal static string ModFolder(string gameDir)
        {
            foreach (var name in ModFolders)
            {
                string folder = Path.Combine(gameDir, "BepInEx", "plugins", name), dll = Path.Combine(folder, name + ".dll");
                if (File.Exists(dll) && !OtherMod(dll)) return folder;
            }
            return null;
        }

        private static string _otherKey; private static bool _other;   // one file is ever asked about again and again
        /// <summary>The other mod's DLL: it names itself "MOTTA Season Recap …" (UTF-8 in its attribute, UTF-16 in its code).</summary>
        internal static bool OtherMod(string file)
        {
            try
            {
                if (Path.GetFileName(file).StartsWith("YagobiRecap", StringComparison.OrdinalIgnoreCase)) return false;
                var info = new FileInfo(file);
                if (!info.Exists || info.Length > 64 * 1024 * 1024) return false;
                string key = info.FullName + "|" + info.Length + "|" + info.LastWriteTimeUtc.Ticks;
                if (key == _otherKey) return _other;
                string text = Encoding.GetEncoding(28591).GetString(File.ReadAllBytes(file));
                const string name = "MOTTA Season Recap";
                _other = text.IndexOf(name, StringComparison.Ordinal) >= 0 || text.IndexOf(string.Join("\0", name.ToCharArray()), StringComparison.Ordinal) >= 0;
                _otherKey = key;
                return _other;
            }
            catch (Exception) { return false; }
        }

        public static bool Installed(string gameDir, out bool ai, out string version)
        {
            ai = false;
            version = null;
            try
            {
                string folder = ModFolder(gameDir);
                if (folder == null) return false;
                string dll = Path.Combine(folder, Path.GetFileName(folder) + ".dll");
                ai = IsAi(folder);
                var marker = new FileInfo(Path.Combine(Path.GetDirectoryName(dll), "test-build.txt")); TestBuildDll = marker.Exists && marker.Length > 0;   // an emptied file counts as removed (remote tools cannot delete)
                try
                {
                    // hot-v1: the plugin dll is the loader (its own number); the 야고비 version is the core's.
                    string text = HotCoreVersion(Path.GetDirectoryName(dll));
                    if (text == null) text = FileVersionInfo.GetVersionInfo(dll).FileVersion;
                    Version parsed;
                    if (!string.IsNullOrEmpty(text) && Version.TryParse(text.Trim(), out parsed)) version = Three(parsed).ToString();
                }
                catch (Exception) { version = null; }
                return true;
            }
            catch (Exception) { return false; }
        }

        /// <summary>hot-v1: the plugin dll is a one-piece plugin (its product has the folder's name, an older or prebuilt install),
        /// not the loader ("YagobiLoader"): a core folder left from an earlier hot install means nothing then.</summary>
        internal static bool OnePiece(string pluginFolder)
        {
            try
            {
                string name = Path.GetFileName(pluginFolder), dll = Path.Combine(pluginFolder, name + ".dll");   // YagobiRecapAI, YagobiRecap …
                return File.Exists(dll) && FileVersionInfo.GetVersionInfo(dll).ProductName == name;
            }
            catch (Exception) { return false; }
        }

        /// <summary>hot-v1: the core waiting to be switched in (core\next.txt, not marked bad), else the one running
        /// (core\current.txt); null without the loader. Same rule in Yagobi-Setup (Game.HotCoreVersion).</summary>
        internal static string HotCoreVersion(string pluginFolder)
        {
            try
            {
                if (OnePiece(pluginFolder)) return null;
                string core = Path.Combine(pluginFolder, "core");
                string bad = File.Exists(Path.Combine(core, "bad.txt")) ? File.ReadAllText(Path.Combine(core, "bad.txt")) : "";
                foreach (string name in new[] { "next.txt", "current.txt" })
                {
                    string file = Path.Combine(core, name);
                    if (!File.Exists(file)) continue;
                    string dir = File.ReadAllText(file).Trim();
                    if (dir.Length == 0 || !File.Exists(Path.Combine(core, dir, "YagobiCore.bin"))) continue;
                    if (name == "next.txt" && Array.Exists(bad.Split('\n'), l => l.Trim() == dir)) continue;
                    string vf = Path.Combine(core, dir, "version.txt");
                    return File.Exists(vf) ? File.ReadAllText(vf).Trim() : dir;
                }
            }
            catch (Exception) { }
            return null;
        }

        private static Version Three(Version v)
        {
            return new Version(Math.Max(0, v.Major), Math.Max(0, v.Minor), Math.Max(0, v.Build));
        }

        private static WebClient NewClient()
        {
            try { ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12; } catch (Exception) { }
            var client = new WebClient();
            client.Encoding = Encoding.UTF8;
            client.Headers[HttpRequestHeader.UserAgent] = "Yagobi-Updater";
            return client;
        }

        /// <summary>Looks at the game folder and at the newest release on GitHub.</summary>
        public static async Task<UpdateInfo> CheckAsync()
        {
            var info = new UpdateInfo();
            try
            {
                info.GameDir = GameDir();
                if (info.GameDir == null) { info.Error = "nogame"; return info; }
                bool ai;
                string installed;
                if (!Installed(info.GameDir, out ai, out installed)) { info.Error = "nomod"; return info; }
                info.Edition = ai ? "AI" : "Basic";
                info.Installed = installed;

                string json;
                using (var client = NewClient())
                    json = await client.DownloadStringTaskAsync(new Uri("https://api.github.com/repos/" + Repository + "/releases/latest"));

                Version best = null;
                string url = null;
                foreach (Match match in Asset.Matches(json ?? ""))
                {
                    if (!string.Equals(match.Groups[2].Value, info.Edition, StringComparison.OrdinalIgnoreCase)) continue;
                    Version found;
                    if (!Version.TryParse(match.Groups[3].Value, out found)) continue;
                    found = Three(found);
                    if (best == null || found > best) { best = found; url = match.Groups[1].Value; }
                }
                if (best == null) { info.Error = "noasset"; return info; }
                info.Latest = best.ToString();
                ReadSetup(json, info);
                info.ZipUrl = url;
                Version current;
                info.Newer = installed == null || !Version.TryParse(installed, out current) || best > Three(current);
                info.TestBuild = TestBuildDll;
                if (info.TestBuild) info.Newer = false;
            }
            catch (Exception e)
            {
                info.Error = "net:" + e.Message;
            }
            return info;
        }

        private static readonly Regex SetupAsset = new Regex(@"""name""\s*:\s*""(Yagobi-Setup-v(\d+(?:\.\d+){1,3})\.exe)""", RegexOptions.IgnoreCase);

        /// <summary>auto-update-v1: the newest Yagobi-Setup-vX.exe of the answer, with its size and SHA-256 when GitHub gives one.
        /// Each asset lists name … size … digest … browser_download_url in that order; the url must end with the same name.</summary>
        internal static void ReadSetup(string json, UpdateInfo info)
        {
            try
            {
                Version best = null;
                foreach (Match m in SetupAsset.Matches(json ?? ""))
                {
                    Version v;
                    if (!Version.TryParse(m.Groups[2].Value, out v)) continue;
                    v = Three(v);
                    if (best != null && v <= best) continue;
                    int end = json.IndexOf("\"browser_download_url\"", m.Index, StringComparison.Ordinal);
                    if (end < 0) continue;
                    var url = Regex.Match(json.Substring(end, Math.Min(600, json.Length - end)), @"""browser_download_url""\s*:\s*""(https://[^""]+)""");
                    if (!url.Success || !url.Groups[1].Value.EndsWith("/" + m.Groups[1].Value, StringComparison.OrdinalIgnoreCase)) continue;
                    string span = json.Substring(m.Index, end - m.Index);
                    var size = Regex.Match(span, @"""size""\s*:\s*(\d+)");
                    var digest = Regex.Match(span, @"""digest""\s*:\s*""sha256:([0-9a-fA-F]{64})""");
                    best = v;
                    info.SetupName = m.Groups[1].Value;
                    info.SetupUrl = url.Groups[1].Value;
                    info.SetupSize = size.Success ? long.Parse(size.Groups[1].Value, CultureInfo.InvariantCulture) : 0;
                    info.SetupSha256 = digest.Success ? digest.Groups[1].Value.ToLowerInvariant() : null;
                }
                // Only a setup at least as new as the edition offered (the basic edition was once numbered lower).
                Version want;
                if (best != null && info.Latest != null && Version.TryParse(info.Latest, out want) && best < Three(want)) { info.SetupUrl = null; info.SetupName = null; }
            }
            catch (Exception) { info.SetupUrl = null; }
        }

        /// <summary>
        /// Downloads the edition's zip and writes the two small scripts that unpack it and run its installer.
        /// Returns the .cmd to start. The .cmd holds only ASCII (a Korean folder name would be garbled by the
        /// console code page) and finds the script beside itself; the script is UTF-8 with BOM, as Windows
        /// PowerShell expects.
        /// </summary>
        public static async Task<string> DownloadAsync(UpdateInfo info, Action<int> progress)
        {
            string parent = Path.Combine(Settings.Folder, "update");
            if (Directory.Exists(parent))
                foreach (var old in Directory.GetDirectories(parent))
                    if (!Path.GetFileName(old).Equals("rollback", StringComparison.OrdinalIgnoreCase))   // the quiet update's copy for going back
                    try { Directory.Delete(old, true); } catch (Exception) { /* still in use: left for next time */ }
            string work = Path.Combine(parent, info.Latest + "-" + DateTime.Now.ToString("HHmmss", CultureInfo.InvariantCulture));
            Directory.CreateDirectory(work);
            string zip = Path.Combine(work, "update.zip");

            using (var client = NewClient())
            {
                client.DownloadProgressChanged += (s, e) =>
                {
                    try { if (progress != null) progress(e.ProgressPercentage); } catch (Exception) { }
                };
                await client.DownloadFileTaskAsync(new Uri(info.ZipUrl), zip);
            }
            if (!File.Exists(zip) || new FileInfo(zip).Length < 200000) throw new IOException("받은 파일이 온전하지 않아요.");

            string game = (info.GameDir ?? "").TrimEnd('\\', '/').Replace("'", "''");
            var script = new StringBuilder();
            script.Append("$code = 1\r\n");
            // The build tool writes UTF-8; without this its Korean lines show as broken characters in the window.
            script.Append("try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }\r\n");
            script.Append("try {\r\n");
            script.Append("    Write-Host 'Yagobi 업데이트를 준비하고 있어요.'\r\n");
            script.Append("    $files = Join-Path $PSScriptRoot 'files'\r\n");
            // Not Expand-Archive: Windows PowerShell reads the Korean file names in the zip with the system
            // code page and stops with "illegal characters in path". The names are UTF-8, so say so.
            script.Append("    if (Test-Path -LiteralPath $files) { Remove-Item -LiteralPath $files -Recurse -Force }\r\n");
            script.Append("    Add-Type -AssemblyName System.IO.Compression.FileSystem\r\n");
            script.Append("    [System.IO.Compression.ZipFile]::ExtractToDirectory((Join-Path $PSScriptRoot 'update.zip'), $files, [System.Text.Encoding]::UTF8)\r\n");
            script.Append("    $installer = Get-ChildItem -LiteralPath $files -Recurse -Filter 'install.ps1' -ErrorAction Stop | Select-Object -First 1\r\n");
            script.Append("    if (-not $installer) { throw '받은 파일에 설치 프로그램이 없어요.' }\r\n");
            script.Append("    & $installer.FullName -GameDir '" + game + "'\r\n");
            script.Append("    $code = $LASTEXITCODE\r\n");
            script.Append("}\r\n");
            script.Append("catch { Write-Host ('업데이트를 끝내지 못했어요. ' + $_.Exception.Message) -ForegroundColor Red }\r\n");
            script.Append("if ($code -ne 0) { [void](Read-Host '창을 닫으려면 Enter를 누르세요') }\r\n");
            script.Append("else { Write-Host '이 창은 5초 뒤에 저절로 닫혀요.'; Start-Sleep -Seconds 5 }\r\n");
            File.WriteAllText(Path.Combine(work, "Yagobi-update.ps1"), script.ToString(), new UTF8Encoding(true));

            string launcher = Path.Combine(work, "Yagobi-update.cmd");
            File.WriteAllText(launcher,
                "@echo off\r\ncd /d \"%~dp0\"\r\n\"%SystemRoot%\\System32\\WindowsPowerShell\\v1.0\\powershell.exe\" -NoProfile -STA -ExecutionPolicy Bypass -File \"%~dp0Yagobi-update.ps1\"\r\n",
                Encoding.ASCII);
            return launcher;
        }

        /// <summary>Opens the installer window.</summary>
        public static void Launch(string launcher)
        {
            Process.Start(new ProcessStartInfo(launcher) { UseShellExecute = true, WorkingDirectory = Path.GetDirectoryName(launcher) ?? "" });
        }
    }
}
