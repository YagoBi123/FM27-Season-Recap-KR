using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;

namespace YagobiManager.Core
{
    /// <summary>recap-v1 (jacob 12-06 "게임 안 시즌 결산만"): Recap = the basic mod with recap-only.txt beside its DLL —
    /// the in-game season review only, no Yagobi.exe, no live server, nothing read during matches.
    /// RecapOverlay and Overlay (jacob 12-23 "설치 때 고르기") add overlays.txt: the overlays inside FM27, with or without the season review.</summary>
    public enum Edition { None, Basic, Ai, Recap, RecapOverlay, Overlay }

    /// <summary>recap-v1: one place for the edition's command-line word, payload zip and plugin folder.</summary>
    public static class Editions
    {
        public const string RecapMarker = "recap-only.txt";
        public const string OverlayMarker = "overlays.txt";
        /// <summary>The kinds without Yagobi.exe: everything happens inside FM27.</summary>
        public static bool Light(Edition e) { return e == Edition.Recap || e == Edition.RecapOverlay || e == Edition.Overlay; }
        /// <summary>install.ps1 -Overlays, which is also what the mod reads from overlays.txt.</summary>
        public static string Overlays(Edition e) { return e == Edition.RecapOverlay ? "recap" : e == Edition.Overlay ? "only" : "off"; }
        public static string Arg(Edition e) { return e == Edition.Ai ? "ai" : e == Edition.Recap ? "recap" : e == Edition.RecapOverlay ? "recap-overlay" : e == Edition.Overlay ? "overlay" : "basic"; }
        public static Edition Parse(string text)
        {
            if (string.Equals(text, "ai", StringComparison.OrdinalIgnoreCase)) return Edition.Ai;
            if (string.Equals(text, "recap", StringComparison.OrdinalIgnoreCase)) return Edition.Recap;
            if (string.Equals(text, "recap-overlay", StringComparison.OrdinalIgnoreCase)) return Edition.RecapOverlay;
            if (string.Equals(text, "overlay", StringComparison.OrdinalIgnoreCase)) return Edition.Overlay;
            return Edition.Basic;
        }
        /// <summary>The payload zip / package folder: the recap edition installs from the basic zip.</summary>
        public static string Package(Edition e) { return e == Edition.Ai ? "ai" : "basic"; }
        public static string PluginFolder(Edition e) { return e == Edition.Ai ? "YagobiRecapAI" : "YagobiRecap"; }
        public static string Config(Edition e) { return e == Edition.Ai ? "yagobi.recap.ai.cfg" : "yagobi.recap.cfg"; }
    }

    /// <summary>What is on this PC: the game folder, its mod loader, our mod and other mods. Never throws.</summary>
    public sealed class GameState
    {
        public string GameDir;
        public bool FoundBySteam;
        public bool FoundByXbox;            // gp-v1: X:\XboxGames\Football Manager 27\Content (Game Pass / Xbox app)
        public string GameProblem;          // null when the folder is a usable FM27 folder
        public int LoaderBuild;             // BepInEx "be.NNN", 0 = not installed / unknown
        public bool LoaderInstalled;
        public bool InteropReady;           // the files BepInEx makes on the game's first start
        public Edition Edition;
        public Version ModVersion;
        public List<string> OtherMods = new List<string>();
        public bool GameRunning;
        public string LogoFolder;
        public int LogoCount;
        public string FaceFolder;           // face-dir-v1: the face pack the mod finds by itself (graphics\faces …)
        public int FaceCount;
        public bool SdkCached;

        public bool LoaderTooOld { get { return LoaderBuild > 0 && LoaderBuild < Game.MinLoaderBuild; } }
    }

    public static class Game
    {
        public const string SteamAppId = "4530370";
        public const int MinLoaderBuild = 785;
        public const int ShippedLoaderBuild = 793;
        /// <summary>name-v1: the last two are the names from before. A mod of its own, "MOTTA Season Recap KR", uses plugins\SeasonRecapKR,
        /// SeasonRecapKR.dll and fm27.seasonrecap.ko.cfg as well: whatever is that mod's is never counted as ours (IsOtherMod).</summary>
        public static readonly string[] OurPluginFolders = { "YagobiRecap", "YagobiRecapAI", "SeasonRecapKR", "SeasonRecapAI" };

        /// <summary>The other mod's DLL (or its .off copy): it names itself "MOTTA Season Recap …", UTF-8 in its attribute, UTF-16 in its code.</summary>
        public static bool IsOtherMod(string file)
        {
            try
            {
                if (Path.GetFileName(file).StartsWith("YagobiRecap", StringComparison.OrdinalIgnoreCase)) return false;
                var info = new FileInfo(file);
                if (!info.Exists || info.Length > 64 * 1024 * 1024) return false;
                string text = Encoding.GetEncoding(28591).GetString(File.ReadAllBytes(file));
                const string name = "MOTTA Season Recap";
                return text.IndexOf(name, StringComparison.Ordinal) >= 0 || text.IndexOf(string.Join("\0", name.ToCharArray()), StringComparison.Ordinal) >= 0;
            }
            catch (Exception) { return false; }
        }

        /// <summary>plugins\SeasonRecapKR holds the other mod's DLL, or its updater (which puts it there at FM27's next start) is installed.</summary>
        public static bool HasOtherMod(string gameDir)
        {
            string dll = Path.Combine(gameDir, "BepInEx", "plugins", "SeasonRecapKR", "SeasonRecapKR.dll");
            return IsOtherMod(dll) || IsOtherMod(dll + ".off") || File.Exists(Path.Combine(gameDir, "BepInEx", "config", "fm27.seasonrecap.updater.cfg"));
        }

        /// <summary>Our DLL (or a copy of it), by name and by what is in it.</summary>
        public static bool IsOurModPath(string file) { return IsOurModFile(Path.GetFileName(file)) && !IsOtherMod(file); }

        /// <summary>The mod's settings and record books in BepInEx\config, under both names. With the other mod here, the earlier basic
        /// names are left alone: by now they may be that mod's.</summary>
        public static List<string> OurConfigFiles(string gameDir)
        {
            var list = new List<string>();
            try
            {
                string dir = Path.Combine(gameDir, "BepInEx", "config");
                if (!Directory.Exists(dir)) return list;
                list.AddRange(Directory.GetFiles(dir, "yagobi.recap*"));
                list.AddRange(Directory.GetFiles(dir, HasOtherMod(gameDir) ? "fm27.seasonrecap.ko.ai*" : "fm27.seasonrecap.ko*"));
            }
            catch (Exception) { }
            return list;
        }

        /// <summary>문서 folders with the saved season reports; SeasonReviews-KO is shared with the other mod when that is here.</summary>
        public static string[] ReportFolders(bool other) { return other ? new[] { "YagobiRecap", "YagobiRecap.tmp" } : new[] { "YagobiRecap", "YagobiRecap.tmp", "SeasonReviews-KO" }; }

        /// <summary>YagobiRecap.dll / YagobiRecapAI.dll, the two earlier names, and their .off / .bak / .old copies; nothing else.</summary>
        public static bool IsOurModFile(string name)
        {
            if (string.IsNullOrEmpty(name)) return false;
            foreach (var stem in new[] { "YagobiRecap.dll", "YagobiRecapAI.dll", "SeasonRecapKR.dll", "SeasonRecapAI.dll" })
                if (name.Equals(stem, StringComparison.OrdinalIgnoreCase) || name.StartsWith(stem + ".", StringComparison.OrdinalIgnoreCase)) return true;
            return false;
        }


        public static string LocalAppData
        {
            get { return Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData); }
        }

        /// <summary>Where the old installer and the mod remember the game folder (shared with Yagobi.exe and the mod).</summary>
        public static string RememberFile { get { return Path.Combine(LocalAppData, "SeasonRecapKR", "gamedir.txt"); } }

        public static string Remembered()
        {
            try
            {
                if (!File.Exists(RememberFile)) return null;
                string folder = File.ReadAllText(RememberFile, Encoding.UTF8).Trim().Trim('\uFEFF').Trim();
                return folder.Length > 0 && Directory.Exists(folder) ? folder : null;
            }
            catch (Exception) { return null; }
        }

        public static void Remember(string folder)
        {
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(RememberFile));
                File.WriteAllText(RememberFile, folder, new UTF8Encoding(true));
            }
            catch (Exception) { }
        }

        /// <summary>null when the folder holds FM27; otherwise a short Korean reason.</summary>
        /// <summary>fm.exe, GameAssembly.dll and the il2cpp metadata are there (any FM on this engine).</summary>
        public static bool HasGameFiles(string folder)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(folder) || !Directory.Exists(folder)) return false;
                foreach (var f in new[] { "fm.exe", "GameAssembly.dll", Path.Combine("fm_Data", "il2cpp_data", "Metadata", "global-metadata.dat") })
                    if (!File.Exists(Path.Combine(folder, f))) return false;
                return true;
            }
            catch (Exception) { return false; }
        }

        /// <summary>
        /// Null when <paramref name="folder"/> is an FM27 folder by the same rule as install.ps1's Resolve-GameFolder:
        /// the game files, and either fm_Data\app.info names Football Manager 27, or (without a product line there)
        /// the folder is called "Football Manager 27" or is Steam's FM27 folder (<paramref name="fromSteam"/>).
        /// </summary>
        public static string CheckFolder(string folder, bool fromSteam = false)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(folder) || !Directory.Exists(folder)) return "폴더가 없어요";
                if (!HasGameFiles(folder)) return "fm.exe가 있는 FM27 게임 폴더가 아니에요";
                string leaf = Path.GetFileName(Path.GetFullPath(folder).TrimEnd('\\', '/'));
                bool isFm27 = fromSteam || string.Equals(leaf, "Football Manager 27", StringComparison.OrdinalIgnoreCase) || IsXboxFolder(folder);
                string info = Path.Combine(folder, "fm_Data", "app.info");
                if (File.Exists(info))
                {
                    var lines = File.ReadAllLines(info, Encoding.UTF8);
                    if (lines.Length > 1 && Regex.IsMatch(lines[1], @"^Football Manager \d{2}\b", RegexOptions.IgnoreCase))
                    {
                        isFm27 = Regex.IsMatch(lines[1], @"^Football Manager 27\b", RegexOptions.IgnoreCase);
                        if (!isFm27) return lines[1].Trim() + " 폴더예요. FM27 폴더를 골라 주세요";
                    }
                }
                return isFm27 ? null : "Football Manager 27 폴더인지 확인하지 못했어요. fm.exe가 있는 FM27 폴더를 골라 주세요";
            }
            catch (Exception e) { return "폴더를 읽지 못했어요: " + e.Message; }
        }

        /// <summary>Steam folders from the registry and the usual places.</summary>
        public static IEnumerable<string> SteamRoots()
        {
            var roots = new List<string>();
#if NETFRAMEWORK
            foreach (var spec in new[] { @"HKCU\Software\Valve\Steam", @"HKLM\SOFTWARE\WOW6432Node\Valve\Steam", @"HKLM\SOFTWARE\Valve\Steam" })
            {
                try
                {
                    var hive = spec.StartsWith("HKCU") ? Microsoft.Win32.Registry.CurrentUser : Microsoft.Win32.Registry.LocalMachine;
                    using (var key = hive.OpenSubKey(spec.Substring(5)))
                    {
                        if (key == null) continue;
                        foreach (var name in new[] { "SteamPath", "InstallPath" })
                            if (key.GetValue(name) is string s && s.Length > 0) roots.Add(s.Replace('/', '\\'));
                    }
                }
                catch (Exception) { }
            }
#endif
            foreach (var pf in new[] { Environment.GetEnvironmentVariable("ProgramFiles(x86)"), Environment.GetEnvironmentVariable("ProgramFiles") })
                if (!string.IsNullOrEmpty(pf)) roots.Add(Path.Combine(pf, "Steam"));
            return roots.Distinct(StringComparer.OrdinalIgnoreCase);
        }

        /// <summary>Library folders listed in libraryfolders.vdf, the Steam folder itself first.</summary>
        public static List<string> Libraries(string steamRoot)
        {
            var list = new List<string> { steamRoot };
            try
            {
                string vdf = Path.Combine(steamRoot, "steamapps", "libraryfolders.vdf");
                if (File.Exists(vdf))
                    foreach (Match m in Regex.Matches(File.ReadAllText(vdf, Encoding.UTF8), "\"path\"\\s*\"([^\"\\r\\n]+)\"", RegexOptions.IgnoreCase))
                        list.Add(m.Groups[1].Value.Replace(@"\\", @"\"));
            }
            catch (Exception) { }
            return list.Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        }

        public static string FindSteamGame(IEnumerable<string> roots)
        {
            foreach (var root in roots)
            {
                foreach (var library in Libraries(root))
                {
                    try
                    {
                        string apps = Path.Combine(library, "steamapps");
                        string manifest = Path.Combine(apps, "appmanifest_" + SteamAppId + ".acf");
                        if (!File.Exists(manifest)) continue;
                        var m = Regex.Match(File.ReadAllText(manifest, Encoding.UTF8), "\"installdir\"\\s*\"([^\"\\\\/:\\r\\n]+)\"", RegexOptions.IgnoreCase);
                        if (!m.Success || m.Groups[1].Value == "." || m.Groups[1].Value == "..") continue;
                        string folder = Path.Combine(apps, "common", m.Groups[1].Value);
                        if (CheckFolder(folder, true) == null) return Path.GetFullPath(folder);
                    }
                    catch (Exception) { }
                }
            }
            return null;
        }

        /// <summary>gp-v1: the Game Pass / Xbox app folder "…\XboxGames\Football Manager 27\Content" (also "…\XboxGames\FM27 …\Content").</summary>
        public static bool IsXboxFolder(string folder)
        {
            try
            {
                var full = Path.GetFullPath(folder).TrimEnd('\\', '/');
                return Regex.IsMatch(full, @"\\XboxGames\\[^\\]*(Football Manager 27|FM ?27)[^\\]*\\Content$", RegexOptions.IgnoreCase);
            }
            catch (Exception) { return false; }
        }

        /// <summary>gp-v1: FM27 installed by the Xbox app (Game Pass): X:\XboxGames\Football Manager 27\Content on any fixed drive, or null.</summary>
        public static string FindXboxGame()
        {
            try
            {
                foreach (var drive in DriveInfo.GetDrives())
                {
                    try
                    {
                        if (drive.DriveType != DriveType.Fixed || !drive.IsReady) continue;
                        string xg = Path.Combine(drive.RootDirectory.FullName, "XboxGames");
                        if (!Directory.Exists(xg)) continue;
                        foreach (var g in Directory.GetDirectories(xg))
                        {
                            string content = Path.Combine(g, "Content");
                            if (IsXboxFolder(content) && CheckFolder(content) == null) return Path.GetFullPath(content);
                        }
                    }
                    catch (Exception) { }
                }
            }
            catch (Exception) { }
            return null;
        }

        /// <summary>ver-proxy-v1 (FM코리아 12-25 "winhttp.dll은 없고 version.dll로 고쳐 써요"): BepInEx is started by one small file
        /// (Doorstop) next to fm.exe. It ships as winhttp.dll, and BepInEx's own help says to rename it to version.dll when that
        /// does not work. Other programs also use these names: only a file that holds Doorstop's settings file name counts.</summary>
        internal static bool IsDoorstop(string file)
        {
            try
            {
                var info = new FileInfo(file);
                if (!info.Exists || info.Length == 0 || info.Length > 4 * 1024 * 1024) return false;
                string text = Encoding.GetEncoding(28591).GetString(File.ReadAllBytes(file));
                return text.IndexOf(string.Join("\0", "doorstop_config.ini".ToCharArray()), StringComparison.Ordinal) >= 0;   // UTF-16 in the DLL
            }
            catch (Exception) { return false; }
        }

        /// <summary>BepInEx's start files in this folder, under either name (normally one; none = BepInEx is not started).</summary>
        internal static List<string> LoaderProxies(string gameDir)
        {
            return new[] { "winhttp.dll", "version.dll" }.Select(n => Path.Combine(gameDir, n)).Where(IsDoorstop).ToList();
        }

        /// <summary>The same question install.ps1 asks: BepInEx's files and its start file are here.</summary>
        internal static bool HasLoader(string gameDir)
        {
            return File.Exists(Path.Combine(gameDir, "BepInEx", "core", "BepInEx.Unity.IL2CPP.dll")) &&
                   (File.Exists(Path.Combine(gameDir, "winhttp.dll")) || IsDoorstop(Path.Combine(gameDir, "version.dll")));
        }

        public static int LoaderBuildOf(string gameDir)
        {
            try
            {
                string core = Path.Combine(gameDir, "BepInEx", "core", "BepInEx.Core.dll");
                if (!File.Exists(core)) return 0;
                var info = FileVersionInfo.GetVersionInfo(core);
                var m = Regex.Match((info.ProductVersion ?? "") + " " + (info.FileVersion ?? ""), @"be\.(\d+)");
                return m.Success ? int.Parse(m.Groups[1].Value) : 0;
            }
            catch (Exception) { return 0; }
        }

        public static Edition InstalledEdition(string gameDir, out Version version)
        {
            version = null;
            try
            {
                // name-v1: the new names first, then the ones from before (an install that has not been updated yet)
                string plugins = Path.Combine(gameDir, "BepInEx", "plugins"), dll = null;
                foreach (var name in new[] { "YagobiRecapAI", "YagobiRecap", "SeasonRecapAI", "SeasonRecapKR" })
                {
                    string f = Path.Combine(plugins, name, name + ".dll");
                    if (dll == null && File.Exists(f)) dll = f;
                }
                if (dll == null) return Edition.None;
                bool isAi = Path.GetFileName(Path.GetDirectoryName(dll)).EndsWith("AI", StringComparison.OrdinalIgnoreCase);
                string plugin = Path.GetDirectoryName(dll), kind = Path.Combine(plugin, Editions.OverlayMarker);
                // issues 366, 370, 380, 396: the other mod's updater has put its DLL over the basic edition. 야고비 counts as installed (with no
                // readable version, so an update goes in) when something else of it is still here; otherwise that mod is simply somebody else's.
                if (IsOtherMod(dll))
                {
                    if (!Directory.Exists(Path.Combine(plugin, "core")) && !File.Exists(Path.Combine(plugin, Editions.RecapMarker))
                        && !File.Exists(Path.Combine(LocalAppData, "Programs", "Yagobi", "Yagobi.exe"))) return Edition.None;
                }
                else
                try
                {
                    string hot = HotCoreVersion(Path.GetDirectoryName(dll));   // hot-v1: the loader's own number is not 야고비's
                    version = Releases.ParseVersion(hot ?? FileVersionInfo.GetVersionInfo(dll).FileVersion);
                }
                catch (Exception) { }
                if (isAi) return Edition.Ai;
                if (!File.Exists(Path.Combine(plugin, Editions.RecapMarker))) return Edition.Basic;
                if (!File.Exists(kind)) return Edition.Recap;
                return File.ReadAllText(kind).Trim().Equals("only", StringComparison.OrdinalIgnoreCase) ? Edition.Overlay : Edition.RecapOverlay;
            }
            catch (Exception) { return Edition.None; }
        }

        /// <summary>hot-v1 (FM 켠 채 업데이트): the loader is installed when core\current.txt exists.</summary>
        public static bool HasHotLoader(string gameDir, Edition edition)
        {
            try { string plugin = Path.Combine(gameDir, "BepInEx", "plugins", Editions.PluginFolder(edition)); return File.Exists(Path.Combine(plugin, "core", "current.txt")) && !OnePiece(plugin); }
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
        /// (core\current.txt); null without the loader. Same rule as Yagobi.exe's Updater.HotCoreVersion.</summary>
        public static string HotCoreVersion(string pluginFolder)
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

        /// <summary>Other mods in BepInEx\plugins (folders and loose dlls), ours left out.</summary>
        public static List<string> OtherMods(string gameDir)
        {
            var list = new List<string>();
            try
            {
                string plugins = Path.Combine(gameDir, "BepInEx", "plugins");
                if (!Directory.Exists(plugins)) return list;
                foreach (var dir in Directory.GetDirectories(plugins))
                {
                    string name = Path.GetFileName(dir);
                    if (IsOtherMod(Path.Combine(dir, "SeasonRecapKR.dll"))) { list.Add("MOTTA Season Recap KR"); continue; }
                    if (OurPluginFolders.Contains(name, StringComparer.OrdinalIgnoreCase)) continue;
                    if (!Directory.EnumerateFiles(dir, "*.dll", SearchOption.AllDirectories).Any()) continue;
                    if (name.StartsWith("SeasonRecap", StringComparison.OrdinalIgnoreCase)) continue;
                    list.Add(name);
                }
                foreach (var dll in Directory.GetFiles(plugins, "*.dll"))
                {
                    string name = Path.GetFileNameWithoutExtension(dll);
                    if (name.StartsWith("SeasonRecap", StringComparison.OrdinalIgnoreCase) || name.StartsWith("SeasonReview", StringComparison.OrdinalIgnoreCase)) continue;
                    list.Add(name);
                }
            }
            catch (Exception) { }
            return list.OrderBy(n => n, StringComparer.OrdinalIgnoreCase).ToList();
        }

        internal static bool LooksLikeFm(Process p)
        {
            try { return System.Text.RegularExpressions.Regex.IsMatch(p.MainWindowTitle ?? "", "Football Manager|FM ?27", System.Text.RegularExpressions.RegexOptions.IgnoreCase); }
            catch (Exception) { return false; }
        }

        public static bool IsGameRunning(string gameDir)
        {
            try
            {
                string expected = gameDir == null ? null : Path.GetFullPath(Path.Combine(gameDir, "fm.exe"));
                foreach (var p in Process.GetProcessesByName("fm"))
                {
                    try
                    {
                        string path = null;
                        try { path = p.MainModule.FileName; } catch (Exception) { }
                        // fm-run-v2 (FM코리아 12-11: still 'FM27이 켜져 있어요' after closing it, ending it in Task Manager and a reboot): a hidden
                        // path counted as FM27 for any program named fm.exe. Hidden path = FM27 only when its window says Football Manager.
                        if (path == null) { if (LooksLikeFm(p)) return true; continue; }
                        if (expected == null || string.Equals(Path.GetFullPath(path), expected, StringComparison.OrdinalIgnoreCase)) return true;
                    }
                    finally { p.Dispose(); }
                }
            }
            catch (Exception) { }
            return false;
        }

        /// <summary>FM27's user-data folders: Documents and OneDrive's Documents.</summary>
        public static List<string> UserDataFolders()
        {
            var list = new List<string>();
            try { list.Add(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "Sports Interactive", "Football Manager 27")); } catch (Exception) { }
            foreach (var v in new[] { "OneDrive", "OneDriveConsumer", "OneDriveCommercial" })
            {
                string od = Environment.GetEnvironmentVariable(v);
                if (!string.IsNullOrWhiteSpace(od)) list.Add(Path.Combine(od, "Documents", "Sports Interactive", "Football Manager 27"));
                if (!string.IsNullOrWhiteSpace(od)) list.Add(Path.Combine(od, "문서", "Sports Interactive", "Football Manager 27"));
            }
            return list.Where(Directory.Exists).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        }

        /// <summary>The logo pack folder the mod will read (graphics\logos under a user-data folder) and how many pictures it has.</summary>
        public static string FindLogoPack(IEnumerable<string> userData, out int pictures)
        {
            pictures = 0;
            string best = null;
            foreach (var root in userData)
            {
                foreach (var candidate in new[] { Path.Combine(root, "graphics", "logos") })
                {
                    try
                    {
                        if (!Directory.Exists(candidate)) continue;
                        int n = CountPictures(candidate, 200000);
                        if (n > pictures) { pictures = n; best = candidate; }
                    }
                    catch (Exception) { }
                }
            }
            return best;
        }

        /// <summary>face-dir-v1: a face pack the mod reads by itself (a folder under graphics whose name says faces /
        /// newgan / portraits / players), with the most pictures. Null when there is none: then the person can pick one.</summary>
        public static string FindFacePack(IEnumerable<string> userData, out int pictures)
        {
            pictures = 0;
            string best = null;
            foreach (var root in userData)
            {
                string graphics = Path.Combine(root, "graphics");
                try
                {
                    if (!Directory.Exists(graphics)) continue;
                    foreach (var candidate in Directory.GetDirectories(graphics))
                    {
                        string name = Path.GetFileName(candidate).ToLowerInvariant();
                        if (!(name.Contains("face") || name.Contains("newgan") || name.Contains("portrait") || name.Contains("player") || name.Contains("얼굴"))) continue;
                        int n = CountPictures(candidate, 200000);
                        if (n > pictures) { pictures = n; best = candidate; }
                    }
                }
                catch (Exception) { }
            }
            return best;
        }

        public static int CountPictures(string folder, int cap)
        {
            int n = 0;
            try
            {
                foreach (var f in Directory.EnumerateFiles(folder, "*.png", SearchOption.AllDirectories))
                {
                    n++;
                    if (n >= cap) break;
                }
            }
            catch (Exception) { }
            return n;
        }

        public static bool SdkCached()
        {
            try
            {
                string cache = Path.Combine(LocalAppData, "SeasonRecapKR");
                return Directory.Exists(cache) && Directory.GetDirectories(cache, "sdk-*").Any(d => File.Exists(Path.Combine(d, "dotnet.exe")));
            }
            catch (Exception) { return false; }
        }

        public static GameState Inspect(string preferred)
        {
            var s = new GameState();
            try
            {
                string steam = FindSteamGame(SteamRoots());
                string folder = !string.IsNullOrWhiteSpace(preferred) ? preferred : Remembered() ?? steam;
                if (folder == null) folder = FindXboxGame();   // gp-v1: Game Pass when there is no Steam FM27
                s.GameDir = folder;
                s.FoundBySteam = folder != null && steam != null && string.Equals(Path.GetFullPath(folder).TrimEnd('\\'), steam.TrimEnd('\\'), StringComparison.OrdinalIgnoreCase);
                s.FoundByXbox = folder != null && !s.FoundBySteam && IsXboxFolder(folder);
                s.GameProblem = folder == null ? "Steam · 게임패스에서 FM27을 찾지 못했어요" : CheckFolder(folder, s.FoundBySteam);
                if (s.GameProblem == null)
                {
                    s.LoaderInstalled = HasLoader(folder);
                    s.LoaderBuild = LoaderBuildOf(folder);
                    s.InteropReady = Directory.Exists(Path.Combine(folder, "BepInEx", "interop")) &&
                                     Directory.EnumerateFiles(Path.Combine(folder, "BepInEx", "interop"), "*.dll").Any();
                    Version v;
                    s.Edition = InstalledEdition(folder, out v);
                    s.ModVersion = v;
                    s.OtherMods = OtherMods(folder);
                    s.GameRunning = IsGameRunning(folder);
                }
                s.LogoFolder = FindLogoPack(UserDataFolders(), out s.LogoCount);
                s.FaceFolder = FindFacePack(UserDataFolders(), out s.FaceCount);
                s.SdkCached = SdkCached();
            }
            catch (Exception e) { s.GameProblem = s.GameProblem ?? e.Message; }
            return s;
        }

        /// <summary>The live dashboard port the mod uses (BepInEx\config\*.cfg [Live] Port), 27027 by default.</summary>
        public static int LivePort(string gameDir)
        {
            foreach (var name in new[] { "yagobi.recap.cfg", "yagobi.recap.ai.cfg", "fm27.seasonrecap.ko.cfg", "fm27.seasonrecap.ko.ai.cfg" })
            {
                try
                {
                    string cfg = Path.Combine(gameDir ?? "", "BepInEx", "config", name);
                    if (!File.Exists(cfg)) continue;
                    string value = Cfg.Get(File.ReadAllLines(cfg), "Live", "Port");
                    int port;
                    if (int.TryParse(value, out port) && port >= 1024 && port <= 65535) return port;
                }
                catch (Exception) { }
            }
            return 27027;
        }
    }

    /// <summary>BepInEx .cfg files (ini style): read and set one value, keeping everything else as it is.</summary>
    public static class Cfg
    {
        public static string Get(IList<string> lines, string section, string key)
        {
            string current = "";
            foreach (var raw in lines)
            {
                string line = raw.Trim();
                if (line.StartsWith("[") && line.EndsWith("]")) { current = line.Substring(1, line.Length - 2).Trim(); continue; }
                if (!string.Equals(current, section, StringComparison.OrdinalIgnoreCase)) continue;
                int eq = line.IndexOf('=');
                if (eq > 0 && string.Equals(line.Substring(0, eq).Trim(), key, StringComparison.OrdinalIgnoreCase))
                    return line.Substring(eq + 1).Trim();
            }
            return null;
        }

        public static List<string> Set(IList<string> lines, string section, string key, string value)
        {
            var result = new List<string>(lines);
            string current = "";
            int sectionEnd = -1;
            bool sectionFound = false;
            for (int i = 0; i < result.Count; i++)
            {
                string line = result[i].Trim();
                if (line.StartsWith("[") && line.EndsWith("]"))
                {
                    if (sectionFound && sectionEnd < 0) sectionEnd = i;
                    current = line.Substring(1, line.Length - 2).Trim();
                    if (string.Equals(current, section, StringComparison.OrdinalIgnoreCase)) sectionFound = true;
                    continue;
                }
                if (!string.Equals(current, section, StringComparison.OrdinalIgnoreCase)) continue;
                int eq = line.IndexOf('=');
                if (eq > 0 && !line.StartsWith("#") && string.Equals(line.Substring(0, eq).Trim(), key, StringComparison.OrdinalIgnoreCase))
                {
                    result[i] = key + " = " + value;
                    return result;
                }
            }
            if (!sectionFound)
            {
                if (result.Count > 0 && result[result.Count - 1].Trim().Length > 0) result.Add("");
                result.Add("[" + section + "]");
                result.Add("");
                result.Add(key + " = " + value);
                return result;
            }
            int at = sectionEnd < 0 ? result.Count : sectionEnd;
            while (at > 0 && result[at - 1].Trim().Length == 0) at--;
            result.Insert(at, key + " = " + value);
            return result;
        }
    }
}
