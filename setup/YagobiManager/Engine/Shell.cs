using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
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

        /// <summary>Writes a .lnk through the Unicode IShellLinkW (WScript.Shell cannot save names outside the ANSI code page, such as Korean on an English Windows).</summary>
        public static void Shortcut(string lnk, string target, string args, string description, string icon)
        {
            Directory.CreateDirectory(Path.GetDirectoryName(lnk));
            var link = (IShellLinkW)new ShellLink();
            try
            {
                link.SetPath(target);
                if (!string.IsNullOrEmpty(args)) link.SetArguments(args);
                link.SetWorkingDirectory(Path.GetDirectoryName(target));
                link.SetDescription(description ?? "");
                link.SetIconLocation(icon ?? target, 0);
                ((System.Runtime.InteropServices.ComTypes.IPersistFile)link).Save(lnk, true);
            }
            finally { Marshal.FinalReleaseComObject(link); }
        }

        [ComImport, Guid("00021401-0000-0000-C000-000000000046")]
        private class ShellLink { }

        [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("000214F9-0000-0000-C000-000000000046")]
        private interface IShellLinkW
        {
            void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder file, int max, IntPtr findData, int flags);
            void GetIDList(out IntPtr idl);
            void SetIDList(IntPtr idl);
            void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder name, int max);
            void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string name);
            void GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder dir, int max);
            void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string dir);
            void GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder args, int max);
            void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string args);
            void GetHotkey(out short hotkey);
            void SetHotkey(short hotkey);
            void GetShowCmd(out int show);
            void SetShowCmd(int show);
            void GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder path, int max, out int index);
            void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string path, int index);
            void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string path, int reserved);
            void Resolve(IntPtr hwnd, int flags);
            void SetPath([MarshalAs(UnmanagedType.LPWStr)] string file);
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
                key.SetValue("DisplayIcon", Editions.Light(edition) || !File.Exists(AppExe) ? ManagerExe : AppExe);   // recap-v1: no Yagobi.exe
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
            NoteWindow();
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

        /// <summary>quiet-start-v1: how the Yagobi window was before this program closed it: front, shown, min or hidden (in the tray).</summary>
        private static string _window;

        private static void NoteWindow()
        {
            if (_window != null) return;
            try
            {
                var list = Process.GetProcessesByName("Yagobi");
                if (list.Length == 0) return;
                uint front;
                GetWindowThreadProcessId(GetForegroundWindow(), out front);
                bool ours = list.Any(p => p.Id == front);
                foreach (var p in list) p.Dispose();
                string note = Path.Combine(Game.LocalAppData, "Yagobi", "window-state.txt");
                string kept = File.Exists(note) ? File.ReadAllText(note).Trim() : "";
                _window = kept == "hidden" || kept == "min" ? kept : ours ? "front" : "shown";
            }
            catch (Exception) { }
        }

        /// <summary>Opens Yagobi again after an update nobody watches, the way it was: it never comes up over the game by itself.</summary>
        public static void ReopenApp()
        {
            try { File.WriteAllText(Path.Combine(Game.LocalAppData, "Yagobi", "reopen.txt"), DateTime.UtcNow.Ticks + "|" + (_window ?? "shown")); } catch (Exception) { }
            StartOutside(AppExe);
        }

        [DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr window, out uint processId);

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

        /// <summary>
        /// Stops the install script and only the helpers it started (powershell, curl, dotnet, MSBuild, the compiler
        /// server, consoles). FM27 and Steam, which the script may have started for the first run, keep running.
        /// </summary>
        public static void KillScript(int pid)
        {
            var allowed = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
            {
                "powershell.exe", "pwsh.exe", "curl.exe", "dotnet.exe", "msbuild.exe", "vbcscompiler.exe",
                "conhost.exe", "cmd.exe", "dotnet-install.exe", "tar.exe", "expand.exe",
            };
            var parents = Snapshot();
            var kill = new List<int> { pid };
            var queue = new Queue<int>(); queue.Enqueue(pid);
            var seen = new HashSet<int> { pid };
            while (queue.Count > 0)
            {
                int cur = queue.Dequeue();
                foreach (var e in parents)
                {
                    if (e.Parent != cur || seen.Contains(e.Pid)) continue;
                    seen.Add(e.Pid);
                    // Children of a process we do not stop (e.g. FM27 started through Steam) are left alone too.
                    if (!allowed.Contains(e.Name)) continue;
                    kill.Add(e.Pid);
                    queue.Enqueue(e.Pid);
                }
            }
            kill.Reverse();
            foreach (int id in kill)
            {
                try { using (var p = Process.GetProcessById(id)) { p.Kill(); p.WaitForExit(3000); } }
                catch (Exception) { }
            }
        }

        private struct ProcEntry { public int Pid; public int Parent; public string Name; }

        private static List<ProcEntry> Snapshot()
        {
            var list = new List<ProcEntry>();
            IntPtr snap = CreateToolhelp32Snapshot(2 /* TH32CS_SNAPPROCESS */, 0);
            if (snap == IntPtr.Zero || snap == new IntPtr(-1)) return list;
            try
            {
                var e = new PROCESSENTRY32W { dwSize = (uint)Marshal.SizeOf(typeof(PROCESSENTRY32W)) };
                if (!Process32FirstW(snap, ref e)) return list;
                do list.Add(new ProcEntry { Pid = (int)e.th32ProcessID, Parent = (int)e.th32ParentProcessID, Name = e.szExeFile ?? "" });
                while (Process32NextW(snap, ref e));
            }
            finally { CloseHandle(snap); }
            return list;
        }

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        private struct PROCESSENTRY32W
        {
            public uint dwSize, cntUsage, th32ProcessID;
            public IntPtr th32DefaultHeapID;
            public uint th32ModuleID, cntThreads, th32ParentProcessID;
            public int pcPriClassBase;
            public uint dwFlags;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string szExeFile;
        }

        [DllImport("kernel32.dll", SetLastError = true)] private static extern IntPtr CreateToolhelp32Snapshot(uint flags, uint pid);
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] private static extern bool Process32FirstW(IntPtr snap, ref PROCESSENTRY32W e);
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] private static extern bool Process32NextW(IntPtr snap, ref PROCESSENTRY32W e);
        [DllImport("kernel32.dll")] private static extern bool CloseHandle(IntPtr h);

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
