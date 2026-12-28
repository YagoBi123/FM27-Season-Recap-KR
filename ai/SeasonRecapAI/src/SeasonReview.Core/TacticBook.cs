using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>tsc-v1 (jacob 12-11 "지금 쓰는 전술 점수 · 순위 · 바꿀 지침", 순위 = 저장한 전술 이름 기준):
    /// ① the names of the tactics the manager saved with FM's own 저장 (문서\Sports Interactive\Football Manager 27\tactics\*.fmf:
    /// name and save time only; the files are never opened) and ② a small per-season book the 야고비 window sends
    /// (best tactic by name, its games and score) so the in-FM recap can say "이번 시즌 전술 성적" in one line.
    /// Read only towards FM; nothing here is sent to the game.</summary>
    internal static class TacticBook
    {
        internal static string File; // set by the plugin
        private static readonly object Gate = new();
        private static Dictionary<string, Entry> _book;
        private static readonly JsonSerializerOptions Options = new() { IncludeFields = true };

        internal sealed class Entry
        {
            public string Career, Club, Season, Name, Best, At;
            public int Games, BestGames, Count;
            public double? Ppg, BestPpg;
            public int? Score, BestScore;
        }

        /// <summary>The saved tactic files, newest first: {"ok":true,"dir":..,"files":[{"n":"Yagobi_Central_9","t":"2026-12-11T00:42:10","kb":2}]}.</summary>
        internal static string FilesJson(string fmFolder)
        {
            var sb = new StringBuilder("{\"ok\":");
            try
            {
                string dir = string.IsNullOrEmpty(fmFolder) ? null : Path.Combine(fmFolder, "tactics");
                if (dir == null || !Directory.Exists(dir)) return "{\"ok\":false,\"why\":\"nofolder\",\"files\":[]}";
                var files = new DirectoryInfo(dir).GetFiles("*.fmf", SearchOption.TopDirectoryOnly)
                    .OrderByDescending(f => f.LastWriteTime).Take(120).ToArray();
                sb.Append("true,\"files\":[");
                for (int i = 0; i < files.Length; i++)
                {
                    if (i > 0) sb.Append(',');
                    sb.Append("{\"n\":").Append(Q(Path.GetFileNameWithoutExtension(files[i].Name)))
                      .Append(",\"t\":").Append(Q(files[i].LastWriteTime.ToString("yyyy-MM-dd'T'HH:mm:ss", CultureInfo.InvariantCulture)))
                      .Append(",\"kb\":").Append(Math.Max(1, (int)Math.Round(files[i].Length / 1024.0)).ToString(CultureInfo.InvariantCulture)).Append('}');
                }
                return sb.Append("]}").ToString();
            }
            catch (Exception e) { return "{\"ok\":false,\"why\":" + Q(e.GetType().Name) + ",\"files\":[]}"; }
        }

        /// <summary>The 야고비 window's season summary (POST body = one Entry as JSON). Kept per save + club + season, last 40.</summary>
        internal static string Save(string body)
        {
            try
            {
                var e = JsonSerializer.Deserialize<Entry>(body ?? "", Options);
                if (e == null || !ValidCareer(e.Career) || string.IsNullOrWhiteSpace(e.Club) || Year(e.Season) == null || string.IsNullOrWhiteSpace(e.Name)) return "{\"ok\":false}";
                e.Name = Clip(e.Name); e.Best = Clip(e.Best); e.Club = Clip(e.Club);
                DiskWrites.Demand("the tactic book");
                lock (Gate)
                {
                    var book = Load();
                    book[e.Career + "||" + Key(e.Club, e.Season)] = e;
                    if (book.Count > 40)
                        foreach (var old in book.OrderBy(kv => kv.Value.At ?? "").Take(book.Count - 40).Select(kv => kv.Key).ToList()) book.Remove(old);
                    if (!string.IsNullOrEmpty(File))
                    {
                        string tmp = File + ".tmp";
                        System.IO.File.WriteAllText(tmp, JsonSerializer.Serialize(book, Options));
                        if (System.IO.File.Exists(File)) System.IO.File.Delete(File);
                        System.IO.File.Move(tmp, File);
                    }
                }
                return "{\"ok\":true}";
            }
            catch (Exception) { return "{\"ok\":false}"; }
        }

        private static bool ValidCareer(string career)
        {
            var parts = career?.Split('|');
            return parts?.Length == 2 && parts.All(p => !string.IsNullOrWhiteSpace(p) && p.Trim() != "-");
        }

        internal static Entry Find(SeasonData d)
        {
            if (string.IsNullOrWhiteSpace(d?.Club) || Year(d.Season) == null) return null;
            // LiveHub sends the original save name, even when the archive uses a linked name.
            string name = d.SaveName ?? d.Career;
            if (d.SaveName != null && d.Career != null) name += d.Career.Substring(CareerLinks.BaseName(d.Career).Length);
            string career = name + "|" + d.CareerStart;
            if (!ValidCareer(career)) return null;
            string key = Key(d.Club, d.Season);
            lock (Gate)
            {
                var book = Load();
                if (book.TryGetValue(career + "||" + key, out var exact)) return exact?.Career == career ? exact : null;
                if (!book.TryGetValue(key, out var old) || old == null || old.Career != null) return null;
                // Another save may already have posted its summary before its recap was recorded.
                if (book.Values.Any(e => e?.Career != null && e.Career != career && e.Club != null && Key(e.Club, e.Season) == key)) return null;
                return OnlyReportedSave(career, key) ? old : null;
            }
        }

        // Never assign an old club/year row to the first save that asks for it.
        private static bool OnlyReportedSave(string career, string key)
        {
            const string suffix = ".tactic-book.json";
            if (File == null || !File.EndsWith(suffix, StringComparison.OrdinalIgnoreCase)) return false;
            try
            {
                bool found = false;
                foreach (string raw in System.IO.File.ReadLines(File.Substring(0, File.Length - suffix.Length) + ".reported.txt"))
                {
                    string line = raw.Trim();
                    if (line.Length == 0 || line[0] == '#') continue;
                    var parts = SeasonEnd.NormaliseKey(line).Split('|');
                    if (parts.Length != 5 || string.IsNullOrWhiteSpace(parts[2]) || parts[2] == "-" || Year(parts[4]) == null) return false;
                    if (Key(parts[2], parts[4]) != key) continue;
                    if (parts[0] + "|" + parts[1] != career) return false;
                    found = true;
                }
                return found;
            }
            catch (Exception) { return false; }
        }

        internal static void Reset() { lock (Gate) _book = null; }

        private static Dictionary<string, Entry> Load()
        {
            if (_book != null) return _book;
            _book = new Dictionary<string, Entry>(StringComparer.Ordinal);
            try
            {
                if (!string.IsNullOrEmpty(File) && System.IO.File.Exists(File))
                    _book = JsonSerializer.Deserialize<Dictionary<string, Entry>>(System.IO.File.ReadAllText(File), Options) ?? _book;
            }
            catch (Exception) { }
            return _book;
        }

        private static string Key(string club, string season) => club.Trim().ToLowerInvariant() + "|" + Year(season);
        private static string Year(string season)
        {
            if (string.IsNullOrEmpty(season)) return null;
            for (int i = 0; i + 4 <= season.Length; i++)
                if (char.IsDigit(season[i]) && char.IsDigit(season[i + 1]) && char.IsDigit(season[i + 2]) && char.IsDigit(season[i + 3])) return season.Substring(i, 4);
            return null;
        }
        private static string Clip(string s) => s == null ? null : (s.Length > 60 ? s.Substring(0, 60) : s).Trim();
        private static string Q(string s)
        {
            var sb = new StringBuilder("\"");
            foreach (char c in s ?? "")
            {
                if (c == '"' || c == '\\') sb.Append('\\').Append(c);
                else if (c < 32) sb.Append("\\u").Append(((int)c).ToString("x4", CultureInfo.InvariantCulture));
                else sb.Append(c);
            }
            return sb.Append('"').ToString();
        }
    }
}
