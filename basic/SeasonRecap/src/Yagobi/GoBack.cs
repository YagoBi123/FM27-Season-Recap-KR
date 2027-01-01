using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;

namespace Yagobi
{
    /// <summary>
    /// go-back-v1 (jacob 01-01): 설정 › 기본 › 직전 버전으로 돌아가기. 야고비 설치·관리 already keeps the last setup programs and can go back
    /// from its 설치 기록; this finds the same entry (setup\history.txt) and starts it the same way, from inside 야고비.
    /// The version being left must not come straight back by itself. The older Yagobi.exe that takes over knows nothing of this file, but
    /// every version since 5.18 leaves a version alone after two failures in update\last.txt (AutoUpdate.GaveUp): so that is what is written.
    /// A newer version than the one left comes in as usual, and 지금 업데이트 still works at any time.
    /// </summary>
    internal static class GoBack
    {
        private static string HistoryFile => Path.Combine(Settings.Folder, "setup", "history.txt");
        private static string LastFile => Path.Combine(Settings.Folder, "update", "last.txt");

        internal sealed class Target { public string Version, Setup; }

        /// <summary>The newest line of the setup history that is older than the version in use, of the same edition, and whose setup
        /// program is still on this PC. Lines: when, version, edition, action, setup program (tab between).</summary>
        internal static Target Find(IEnumerable<string> lines, string installed, string edition, Func<string, bool> exists)
        {
            Version now, v;
            if (!Version.TryParse(installed ?? "", out now)) return null;
            string want = edition == "AI" ? "ai" : "basic";
            foreach (var line in lines.Reverse())
            {
                var p = line.Split('\t');
                if (p.Length < 5 || p[4].Length == 0 || !string.Equals(p[2], want, StringComparison.OrdinalIgnoreCase)) continue;
                if (!Version.TryParse(p[1], out v) || v >= now || !exists(p[4])) continue;
                return new Target { Version = p[1], Setup = p[4] };
            }
            return null;
        }

        /// <summary>The version to go back to, or null; <paramref name="installed"/> is the one in use.</summary>
        internal static Target Now(out string installed, out string edition)
        {
            installed = null; edition = null;
            try
            {
                bool ai; string dir = Updater.GameDir();
                if (dir == null || !Updater.Installed(dir, out ai, out installed) || installed == null || !File.Exists(HistoryFile)) return null;
                edition = ai ? "AI" : "Basic";
                return Find(File.ReadAllLines(HistoryFile, Encoding.UTF8), installed, edition, File.Exists);
            }
            catch (Exception) { return null; }
        }

        internal static string[] SkipLines(string version, DateTime at) => new[]
        {
            "result=skip", "from=", "to=" + version, "at=" + at.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture), "error=", "log=", "fails=2",
        };

        /// <summary>Starts the older setup program; its own window leads on (it asks to close FM27 when that is open).</summary>
        internal static string Start()
        {
            string installed, edition;
            var t = Now(out installed, out edition);
            if (t == null) return null;
            byte[] before = null; try { if (File.Exists(LastFile)) before = File.ReadAllBytes(LastFile); } catch (Exception) { }
            Directory.CreateDirectory(Path.GetDirectoryName(LastFile));
            File.WriteAllLines(LastFile, SkipLines(installed, DateTime.Now), new UTF8Encoding(false));
            try { Process.Start(new ProcessStartInfo(t.Setup, "--install --edition " + (edition == "AI" ? "ai" : "basic") + " --action 되돌리기") { UseShellExecute = true }).Dispose(); }
            catch (Exception) { try { if (before != null) File.WriteAllBytes(LastFile, before); else File.Delete(LastFile); } catch (Exception) { } throw; }
            return t.Version;
        }
    }
}
