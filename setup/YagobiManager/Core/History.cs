using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;

namespace YagobiManager.Core
{
    public sealed class HistoryEntry
    {
        public DateTime When;     // local time
        public string Version;    // "5.18.1"
        public Edition Edition;
        public string Action;     // 설치 / 업데이트 / 복구 / 판 바꾸기 / 되돌리기
        public string SetupCopy;  // the setup program kept for going back to this version, or null
    }

    /// <summary>Installs done on this PC (newest first), kept in %LOCALAPPDATA%\Yagobi\setup\history.txt.</summary>
    public static class History
    {
        public static string Folder { get { return Path.Combine(Game.LocalAppData, "Yagobi", "setup"); } }
        public static string FilePath { get { return Path.Combine(Folder, "history.txt"); } }

        public static List<HistoryEntry> Load() { return Load(FilePath); }

        public static List<HistoryEntry> Load(string file)
        {
            var list = new List<HistoryEntry>();
            try
            {
                if (!File.Exists(file)) return list;
                foreach (var line in File.ReadAllLines(file, Encoding.UTF8))
                {
                    var p = line.Split('\t');
                    if (p.Length < 4) continue;
                    DateTime when;
                    if (!DateTime.TryParseExact(p[0], "yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out when)) continue;
                    list.Add(new HistoryEntry
                    {
                        When = when,
                        Version = p[1],
                        Edition = Editions.Parse(p[2]),
                        Action = p[3],
                        SetupCopy = p.Length > 4 && p[4].Length > 0 && File.Exists(p[4]) ? p[4] : null,
                    });
                }
            }
            catch (Exception) { }
            return list.OrderByDescending(e => e.When).ToList();
        }

        public static void Add(HistoryEntry entry) { Add(FilePath, entry); }

        public static void Add(string file, HistoryEntry entry)
        {
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(file));
                var lines = File.Exists(file) ? File.ReadAllLines(file, Encoding.UTF8).ToList() : new List<string>();
                lines.Add(string.Join("\t", entry.When.ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture), entry.Version,
                    Editions.Arg(entry.Edition), entry.Action, entry.SetupCopy ?? ""));
                if (lines.Count > 40) lines = lines.Skip(lines.Count - 40).ToList();
                File.WriteAllLines(file, lines, new UTF8Encoding(false));
            }
            catch (Exception) { }
        }

        public static string Ko(Edition e) { return e == Edition.Ai ? "AI판" : e == Edition.Basic ? "기본판" : e == Edition.Recap ? "결산만" : e == Edition.RecapOverlay ? "결산 + 오버레이" : e == Edition.Overlay ? "오버레이만" : "없음"; }
    }
}
