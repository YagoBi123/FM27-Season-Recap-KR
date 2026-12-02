using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Threading;
using Microsoft.Win32;
using YagobiManager.Core;

namespace YagobiManager.Engine
{
    /// <summary>Windows bits: folders, shortcuts, the Apps &amp; Features entry, processes.</summary>
    internal static class Shell
    {
        public const string UninstallKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\Yagobi";
        /// <summary>The Inno Setup installer used up to v5.18 (its AppId + "_is1").</summary>
        public const string OldInnoKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\{8F1C2A6E-5B7D-4E3A-9C21-7A0D4B6E9F13}_is1";

        public static string AppFolder { get { return Path.Combine(Game.LocalAppData, "Programs", "Yagobi"); } }
        public static string AppExe { get { return Path.Combine(AppFolder, "Yagobi.exe"); } }
        public static string ManagerExe { get { return Path.Combine(AppFolder, "Yagobi-Setup.exe"); } }
        public static string StartMenuFolder { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "Yagobi"); } }
        public static string Desktop { get { return Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory); } }
        public static string LogFolder { get { return Path.Combine(History.Folder, "logs"); } }

        public static bool AppInstalled { get { return File.Exists(AppExe); } }

        public static void Shortcut(string lnk, string target, string args, string description, string icon)
        {
            Directory.CreateDirectory(Path.GetDirectoryName(lnk));
            var type = Type.GetTypeFromProgID("WScript.Shell");
            dynamic shell = Activator.CreateInstance(type);
            try
            {
                dynamic link = shell.CreateShortcut(lnk);
                link.TargetPath = target;
                if (!string.IsNullOrEmpty(args)) link.Arguments = args;
                link.WorkingDirectory = Path.GetDirectoryName(target);
                link.Description = description ?? "";
                link.IconLocation = (icon ?? target) + ",0";
                link.Save();
            }
            finally { System.Runtime.InteropServices.Marshal.FinalReleaseComObject(shell); }
        }

        public static void TryDelete(string file)
        {
            try { if (File.Exists(file)) File.Delete(file); } catch (Exception) { }
        }

        public static void TryDeleteFolder(string folder)
        {
            for (int i = 0; i < 3; i++)
            {
                try { if (Directory.Exists(folder)) Directory.Delete(folder, true); return; }
                catch (Exception) { Thread.Sleep(400); }
            }
        }

        public static void Register(Version version, Edition edition, long sizeKb)
        {
            using (var key = Registry.CurrentUser.CreateSubKey(UninstallKey))
            {
                key.SetValue("DisplayName", "Yagobi · 야고비 (FM27)");
                key.SetValue("DisplayVersion", Releases.Show(version));
                key.SetValue("Publisher", "YagoBi123 (무료 팬 프로젝트)");
                key.SetValue("DisplayIcon", AppExe);
                key.SetValue("InstallLocation", AppFolder);
                key.SetValue("UninstallString", "\"" + ManagerExe + "\" --uninstall");
                key.SetValue("QuietUninstallString", "\"" + ManagerExe + "\" --uninstall --quiet");
                key.SetValue("ModifyPath", "\"" + ManagerExe + "\"");
                key.SetValue("URLInfoAbout", "https://github.com/" + Releases.Repository);
                key.SetValue("HelpLink", "https://github.com/" + Releases.Repository + "/issues");
                key.SetValue("Comments", History.Ko(edition));
                key.SetValue("EstimatedSize", (int)Math.Min(int.MaxValue, Math.Max(1, sizeKb)), RegistryValueKind.DWord);
                key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
                key.SetValue("Language", 0x412, RegistryValueKind.DWord);
            }
        }

        public static void Unregister()
        {
            try { Registry.CurrentUser.DeleteSubKeyTree(UninstallKey, false); } catch (Exception) { }
        }

        /// <summary>Takes over from the old Inno Setup installation: its Apps &amp; Features entry and uninstaller files go.</summary>
        public static bool RetireOldInstaller()
        {
            bool found = false;
            try
            {
                using (var key = Registry.CurrentUser.OpenSubKey(OldInnoKey)) found = key != null;
                if (found) Registry.CurrentUser.DeleteSubKeyTree(OldInnoKey, false);
            }
            catch (Exception) { }
            try
            {
                if (Directory.Exists(AppFolder))
                    foreach (var f in Directory.GetFiles(AppFolder, "unins*.*")) TryDelete(f);
            }
            catch (Exception) { }
            foreach (var name in new[] { "시작하기 (기본판).lnk", "시작하기 (AI판).lnk", "Yagobi 제거.lnk" })
                TryDelete(Path.Combine(StartMenuFolder, name));
            return found;
        }

        public static long FolderSizeKb(string folder)
        {
            try { return Directory.EnumerateFiles(folder, "*", SearchOption.AllDirectories).Sum(f => new FileInfo(f).Length) / 1024; }
            catch (Exception) { return 0; }
        }

        /// <summary>Closes Yagobi windows started from <paramref name="folder"/>; true when one was open.</summary>
        public static bool CloseApp(string folder)
        {
            bool any = false;
            foreach (var p in Process.GetProcessesByName("Yagobi"))
            {
                try
                {
                    string path = null;
                    try { path = p.MainModule.FileName; } catch (Exception) { }
                    if (path != null && !path.StartsWith(folder, StringComparison.OrdinalIgnoreCase)) continue;
                    any = true;
                    try { p.CloseMainWindow(); } catch (Exception) { }
                    if (!p.WaitForExit(4000)) { try { p.Kill(); p.WaitForExit(3000); } catch (Exception) { } }
                }
                catch (Exception) { }
                finally { p.Dispose(); }
            }
            return any;
        }

        /// <summary>Starts a program through Explorer, so it is not a child of this one (nor of FM27 for Steam).</summary>
        public static void StartOutside(string file, string args = null)
        {
            try
            {
                if (string.IsNullOrEmpty(args))
                    Process.Start(new ProcessStartInfo(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows), "explorer.exe"), "\"" + file + "\"") { UseShellExecute = false });
                else
                    Process.Start(new ProcessStartInfo(file, args) { UseShellExecute = true, WorkingDirectory = Path.GetDirectoryName(file) });
            }
            catch (Exception)
            {
                try { Process.Start(new ProcessStartInfo(file, args ?? "") { UseShellExecute = true }); } catch (Exception) { }
            }
        }

        public static void Open(string target)
        {
            try { Process.Start(new ProcessStartInfo(target) { UseShellExecute = true }); } catch (Exception) { }
        }

        public static void KillTree(int pid)
        {
            try
            {
                var p = Process.Start(new ProcessStartInfo("taskkill.exe", "/T /F /PID " + pid) { CreateNoWindow = true, UseShellExecute = false });
                if (p != null) p.WaitForExit(5000);
            }
            catch (Exception) { }
        }

        /// <summary>Asks FM27 to close the way its own window close button does (it may still ask to save).</summary>
        public static void AskGameToClose()
        {
            foreach (var p in Process.GetProcessesByName("fm"))
            {
                try { p.CloseMainWindow(); } catch (Exception) { }
                finally { p.Dispose(); }
            }
        }

        public static void KeepNewest(string folder, string pattern, int keep, IEnumerable<string> alsoKeep)
        {
            try
            {
                var protect = new HashSet<string>(alsoKeep ?? new string[0], StringComparer.OrdinalIgnoreCase);
                foreach (var f in new DirectoryInfo(folder).GetFiles(pattern).OrderByDescending(f => f.LastWriteTimeUtc).Skip(keep))
                    if (!protect.Contains(f.FullName)) TryDelete(f.FullName);
            }
            catch (Exception) { }
        }
    }
}
