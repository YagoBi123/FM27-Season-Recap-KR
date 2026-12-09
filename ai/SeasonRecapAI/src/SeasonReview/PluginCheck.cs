using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    /// <summary>
    /// v5.17 플러그인 점검: which BepInEx plugins are in the plugins folder, which of them loaded in this
    /// game session, and what the BepInEx log says about each (errors, warnings, missing dependencies,
    /// incompatibilities, two copies of the same plugin). A plugin can be turned off and on again: its DLL
    /// is renamed to ".dll.off" (BepInEx only loads ".dll"), which takes effect the next time FM27 starts.
    /// Nothing outside BepInEx\plugins is touched, and this mod never turns itself off.
    /// </summary>
    internal static class PluginCheck
    {
        private static string PluginsDir => BepInEx.Paths.PluginPath;
        private static string LogFile => Path.Combine(BepInEx.Paths.BepInExRootPath, "LogOutput.log");

        private sealed class Entry
        {
            public string File, Name, Version, Folder, Product;
            public bool Off, Loaded, Self;
            public int Errors, Warnings;
            public readonly List<string> Notes = new List<string>();
        }

        public static string StatusJson()
        {
            try
            {
                var list = new List<Entry>();
                string root = PluginsDir;
                if (Directory.Exists(root))
                {
                    foreach (string f in Directory.GetFiles(root, "*.dll", SearchOption.AllDirectories)
                                 .Concat(Directory.GetFiles(root, "*.dll.off", SearchOption.AllDirectories)))
                    {
                        string rel = f.Substring(root.Length).TrimStart('\\', '/');
                        var e = new Entry { File = rel, Off = f.EndsWith(".off", StringComparison.OrdinalIgnoreCase), Folder = Path.GetDirectoryName(rel) ?? "" };
                        try
                        {
                            var vi = System.Diagnostics.FileVersionInfo.GetVersionInfo(f);
                            e.Version = vi.FileVersion ?? vi.ProductVersion ?? "";
                            e.Product = vi.ProductName ?? "";
                        }
                        catch (Exception) { e.Product = ""; e.Version = ""; }
                        e.Name = Path.GetFileNameWithoutExtension(e.Off ? f.Substring(0, f.Length - 4) : f);
                        e.Self = string.Equals(Path.GetFullPath(f), Path.GetFullPath(Path.Combine(Plugin.Folder ?? "", "SeasonRecapAI.dll")), StringComparison.OrdinalIgnoreCase);
                        list.Add(e);
                    }
                }

                // The log of this game session: "Loading [Name 1.2.3]" for each plugin BepInEx started,
                // and the error/warning lines tagged with the plugin's name.
                var loaded = new List<KeyValuePair<string, string>>();
                var problems = new List<string>();
                string log = "";
                try
                {
                    if (File.Exists(LogFile))
                        using (var fs = new FileStream(LogFile, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
                        using (var sr = new StreamReader(fs, Encoding.UTF8))
                            log = sr.ReadToEnd();
                }
                catch (Exception) { log = ""; }
                if (log.Length > 4_000_000) log = log.Substring(log.Length - 4_000_000);
                var lines = log.Split('\n');
                var loadRx = new Regex(@"Loading \[(.+?) ([0-9][0-9A-Za-z\.\-\+]*)\]");
                var tagRx = new Regex(@"^\[(Error|Warning|Fatal)\s*:\s*(.+?)\]\s*(.*)$");
                var byTag = new Dictionary<string, int[]>(StringComparer.OrdinalIgnoreCase);
                var tagNotes = new Dictionary<string, List<string>>(StringComparer.OrdinalIgnoreCase);
                foreach (string raw in lines)
                {
                    string line = raw.TrimEnd('\r');
                    var m = loadRx.Match(line);
                    if (m.Success) { loaded.Add(new KeyValuePair<string, string>(m.Groups[1].Value.Trim(), m.Groups[2].Value.Trim())); continue; }
                    var t = tagRx.Match(line);
                    if (t.Success)
                    {
                        string tag = t.Groups[2].Value.Trim(), text = t.Groups[3].Value.Trim();
                        if (!byTag.TryGetValue(tag, out var c)) byTag[tag] = c = new int[2];
                        if (t.Groups[1].Value == "Warning") c[1]++; else c[0]++;
                        if (!tagNotes.TryGetValue(tag, out var nl)) tagNotes[tag] = nl = new List<string>();
                        if (nl.Count < 3 && text.Length > 0) nl.Add(text.Length > 160 ? text.Substring(0, 160) + "…" : text);
                    }
                    if (line.IndexOf("Could not load", StringComparison.OrdinalIgnoreCase) >= 0
                        || line.IndexOf("missing dependenc", StringComparison.OrdinalIgnoreCase) >= 0
                        || line.IndexOf("incompatible", StringComparison.OrdinalIgnoreCase) >= 0
                        || line.IndexOf("Skipping", StringComparison.Ordinal) >= 0 && line.IndexOf("plugin", StringComparison.OrdinalIgnoreCase) >= 0)
                        if (problems.Count < 12) problems.Add(line.Length > 200 ? line.Substring(0, 200) + "…" : line);
                }

                foreach (var e in list)
                {
                    string n = Norm(e.Product), fn = Norm(e.Name);
                    var hit = loaded.FirstOrDefault(kv => { string k = Norm(kv.Key); return k.Length > 2 && (k == n || k == fn || n.Contains(k) || fn.Contains(k) || k.Contains(fn) && fn.Length > 3); });
                    if (hit.Key != null)
                    {
                        e.Loaded = true;
                        if (!string.IsNullOrEmpty(hit.Value) && !string.IsNullOrEmpty(e.Version) && !e.Version.StartsWith(hit.Value, StringComparison.Ordinal) && !hit.Value.StartsWith(e.Version, StringComparison.Ordinal))
                            e.Notes.Add("파일 버전 " + e.Version + " · 실행 중 버전 " + hit.Value + " (게임을 다시 켜면 맞춰져요)");
                        foreach (var kv in byTag)
                        {
                            string k = Norm(kv.Key);
                            if (k.Length > 2 && (k == Norm(hit.Key) || k == n || k == fn))
                            {
                                e.Errors += kv.Value[0]; e.Warnings += kv.Value[1];
                                if (tagNotes.TryGetValue(kv.Key, out var nl)) e.Notes.AddRange(nl);
                            }
                        }
                    }
                    foreach (string p in problems)
                        if (fn.Length > 3 && Norm(p).Contains(fn)) { e.Errors++; e.Notes.Add(p); }
                }
                // Two copies of the same plugin (same name, both switched on).
                foreach (var g in list.Where(x => !x.Off).GroupBy(x => Norm(x.Name)).Where(g => g.Key.Length > 2 && g.Count() > 1))
                    foreach (var e in g) e.Notes.Add("같은 플러그인이 " + g.Count() + "개 있어요: " + string.Join(", ", g.Select(x => x.File)));

                var b = new StringBuilder();
                b.Append("{\"ok\":true,\"logFound\":").Append(log.Length > 0 ? "true" : "false").Append(",\"loadedCount\":").Append(loaded.Count).Append(",\"plugins\":[");
                bool first = true;
                foreach (var e in list.OrderBy(x => x.Folder).ThenBy(x => x.File))
                {
                    if (!first) b.Append(','); first = false;
                    b.Append("{\"file\":\"").Append(J(e.File)).Append("\",\"name\":\"").Append(J(e.Name)).Append("\",\"product\":\"").Append(J(e.Product)).Append("\",\"version\":\"").Append(J(e.Version))
                     .Append("\",\"off\":").Append(e.Off ? "true" : "false").Append(",\"loaded\":").Append(e.Loaded ? "true" : "false")
                     .Append(",\"self\":").Append(e.Self ? "true" : "false").Append(",\"errors\":").Append(e.Errors).Append(",\"warnings\":").Append(e.Warnings)
                     .Append(",\"notes\":[").Append(string.Join(",", e.Notes.Distinct().Take(5).Select(x => "\"" + J(x) + "\""))).Append("]}");
                }
                b.Append("],\"problems\":[").Append(string.Join(",", problems.Select(x => "\"" + J(x) + "\""))).Append("]}");
                return b.ToString();
            }
            catch (Exception ex)
            {
                return "{\"ok\":false,\"error\":\"" + J(ex.Message) + "\"}";
            }
        }

        /// <summary>Turns one plugin off (".dll" → ".dll.off") or back on. Only files inside BepInEx\plugins, never this mod.</summary>
        public static string Toggle(string body)
        {
            try
            {
                string rel = (body ?? "").Trim().Trim('"').Replace('/', '\\');
                if (rel.Length == 0 || rel.Length > 260 || rel.Contains("..") || Path.IsPathRooted(rel)) return "{\"ok\":false,\"error\":\"bad name\"}";
                string root = Path.GetFullPath(PluginsDir).TrimEnd('\\') + "\\";
                string full = Path.GetFullPath(Path.Combine(root, rel));
                if (!full.StartsWith(root, StringComparison.OrdinalIgnoreCase) || !File.Exists(full)) return "{\"ok\":false,\"error\":\"not found\"}";
                bool off = full.EndsWith(".dll.off", StringComparison.OrdinalIgnoreCase);
                if (!off && !full.EndsWith(".dll", StringComparison.OrdinalIgnoreCase)) return "{\"ok\":false,\"error\":\"not a plugin\"}";
                if (string.Equals(full, Path.GetFullPath(Path.Combine(Plugin.Folder ?? "", "SeasonRecapAI.dll")), StringComparison.OrdinalIgnoreCase)) return "{\"ok\":false,\"error\":\"self\"}";
                string to = off ? full.Substring(0, full.Length - 4) : full + ".off";
                if (File.Exists(to)) return "{\"ok\":false,\"error\":\"exists\"}";
                File.Move(full, to);
                Plugin.L.LogInfo("Yagobi plugin check: " + rel + (off ? " on" : " off") + " (applies when FM27 restarts)");
                return "{\"ok\":true,\"off\":" + (off ? "false" : "true") + ",\"file\":\"" + J(to.Substring(root.Length)) + "\"}";
            }
            catch (Exception ex)
            {
                return "{\"ok\":false,\"error\":\"" + J(ex.Message) + "\"}";
            }
        }

        private static string Norm(string s) { return Regex.Replace((s ?? "").ToLowerInvariant(), "[^a-z0-9가-힣]", ""); }

        private static string J(string s)
        {
            var b = new StringBuilder();
            foreach (char c in s ?? "")
            {
                if (c == '"' || c == '\\') b.Append('\\').Append(c);
                else if (c < ' ') b.Append(' ');
                else b.Append(c);
            }
            return b.ToString();
        }
    }
}
