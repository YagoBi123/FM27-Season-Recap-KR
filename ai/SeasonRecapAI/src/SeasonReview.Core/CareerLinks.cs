using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>
    /// v5.20 (GitHub #34): one career, several save names. 야고비 keeps a career's archive under the game's save name
    /// ("Manager - Club"), so a copy saved under another name (older saves loaded to make past season reviews, or a
    /// "Save As") starts an archive of its own and the seasons never meet. A save whose start and club match an
    /// archive with another name is offered on the dashboard; once the person links them, every name of the group reads
    /// and writes one archive (the "primary" name), and what the other names had is copied into it (never over it).
    /// The person decides: two different careers can share a start date and a club (a restart).
    /// </summary>
    internal static class CareerLinks
    {
        public const string FileName = "career-links.json";
        internal sealed class LinkFile
        {
            /// <summary>save name + "\n" + start → primary save name.</summary>
            public Dictionary<string, string> map { get; set; } = new(StringComparer.Ordinal);
            /// <summary>"save\nstart\nother": pairs the person said are different careers.</summary>
            public List<string> declined { get; set; } = new();
        }
        internal sealed class Member { public string name, start; public HashSet<string> clubs = new(StringComparer.Ordinal); public List<(string Club, string Season)> seasons = new(); }
        internal sealed class Candidate { public string name, clubs, first, last; public int n; }

        private static readonly object Gate = new();
        private static string _dir, _statePath, _save, _start, _club, _season;

        private static string Key(string name, string start) => name + "\n" + start;

        /// <summary>Before anything reads or writes the archive: the save's own name goes to <see cref="SeasonData.SaveName"/>
        /// and <see cref="SeasonData.Career"/> becomes the group's name when the save was linked. Also lists the archives
        /// that look like the same career (for the dashboard to offer). Never throws.</summary>
        public static void Apply(string directory, string statePath, SeasonData d, Action<string> warn)
        {
            try
            {
                if (d?.Career == null || d.CareerStart == null) return;
                d.SaveName ??= d.Career;
                lock (Gate)
                {
                    _dir = directory; _statePath = statePath; _save = d.SaveName; _start = d.CareerStart; _club = d.Club; _season = d.Season;
                    var links = Load(directory);
                    if (links.map.TryGetValue(Key(d.SaveName, d.CareerStart), out var primary) && !string.IsNullOrEmpty(primary)) d.Career = primary;
                    d.LinkCandidates = Candidates(links, d.SaveName, d.Career, d.CareerStart, d.Club);
                }
            }
            catch (Exception e) { warn?.Invoke("Career links: " + e.Message); }
        }

        /// <summary>The archive name a save writes to (its group's when linked). Never throws.</summary>
        public static string GroupOf(string directory, string save, string start)
        {
            try
            {
                if (directory == null || save == null || start == null) return save;
                lock (Gate)
                    return Load(directory).map.TryGetValue(Key(save, start), out var p) && !string.IsNullOrEmpty(p) ? p : save;
            }
            catch (Exception) { return save; }
        }

        private static List<Candidate> Candidates(LinkFile links, string save, string group, string start, string club)
        {
            var list = new List<Candidate>();
            if (club == null) return list;
            foreach (var m in Members(_statePath).Where(m => m.start == start && m.name != save))
            {
                string theirs = links.map.TryGetValue(Key(m.name, start), out var p) ? p : m.name;
                if (theirs == group || m.name == group) continue; // already one archive
                if (links.declined.Contains(save + "\n" + start + "\n" + m.name)) continue;
                if (!m.clubs.Contains(club)) continue;
                var seasons = m.seasons.Select(s => s.Season).Distinct().OrderBy(s => s, StringComparer.Ordinal).ToList();
                list.Add(new Candidate { name = m.name, clubs = string.Join(", ", m.clubs), first = seasons.FirstOrDefault(), last = seasons.LastOrDefault(), n = seasons.Count });
            }
            return list.OrderByDescending(c => c.last, StringComparer.Ordinal).Take(12).ToList();
        }

        /// <summary>Archives known from the "already reported" list: name|start|club|division|season per season review.</summary>
        internal static List<Member> Members(string statePath)
        {
            var all = new Dictionary<string, Member>(StringComparer.Ordinal);
            if (statePath == null || !File.Exists(statePath)) return new List<Member>();
            foreach (var raw in File.ReadAllLines(statePath))
            {
                var line = raw.Trim();
                if (line.Length == 0 || line[0] == '#') continue;
                var parts = SeasonEnd.NormaliseKey(line).Split('|');
                if (parts.Length < 5) continue;
                string name = parts[0], start = parts[1], club = parts[2], season = parts[parts.Length - 1];
                if (!all.TryGetValue(Key(name, start), out var m)) all[Key(name, start)] = m = new Member { name = name, start = start };
                m.clubs.Add(club);
                m.seasons.Add((club, season));
            }
            return all.Values.ToList();
        }

        /// <summary>The dashboard's answer: {"action":"link"|"decline"|"unlink","names":[…]}. Returns a JSON reply.</summary>
        public static string Act(string body, Action<string> warn)
        {
            try
            {
                using var doc = JsonDocument.Parse(body ?? "{}");
                string action = doc.RootElement.TryGetProperty("action", out var a) ? a.GetString() : null;
                var names = doc.RootElement.TryGetProperty("names", out var n) && n.ValueKind == JsonValueKind.Array
                    ? n.EnumerateArray().Select(x => x.GetString()).Where(x => !string.IsNullOrEmpty(x)).Distinct().ToList() : new List<string>();
                lock (Gate)
                {
                    if (_dir == null || _save == null || _start == null) return "{\"ok\":false,\"error\":\"no save yet\"}";
                    var links = Load(_dir);
                    if (action == "unlink")
                    {
                        links.map.Remove(Key(_save, _start));
                        Save(_dir, links);
                        return "{\"ok\":true}";
                    }
                    if (action == "decline")
                    {
                        foreach (var name in names) { var k = _save + "\n" + _start + "\n" + name; if (!links.declined.Contains(k)) links.declined.Add(k); }
                        Save(_dir, links);
                        return "{\"ok\":true}";
                    }
                    if (action != "link" || names.Count == 0) return "{\"ok\":false,\"error\":\"nothing to do\"}";
                    var members = Members(_statePath).Where(m => m.start == _start).ToDictionary(m => m.name, StringComparer.Ordinal);
                    string Group(string name) => links.map.TryGetValue(Key(name, _start), out var p) ? p : name;
                    string Newest(string name) => members.Values.Where(m => Group(m.name) == Group(name)).SelectMany(m => m.seasons.Select(s => s.Season))
                        .DefaultIfEmpty("").Max(StringComparer.Ordinal);
                    // The group keeps the name with the newest season: the save being played. A tie keeps the other name,
                    // the one the dashboard has already been using (a "Save As" copy joins it).
                    string mine = Group(_save), primary = mine;
                    string best = string.CompareOrdinal(Newest(_save), _season ?? "") >= 0 ? Newest(_save) : _season ?? "";
                    foreach (var name in names)
                    {
                        string theirs = Group(name), top = Newest(name);
                        if (string.CompareOrdinal(top, best) >= 0 && theirs != mine) { primary = theirs; best = top; }
                    }
                    var moved = new List<string>();
                    foreach (var name in names.Append(_save).Distinct())
                    {
                        string from = Group(name);
                        // Everyone who pointed at the old group name follows it.
                        foreach (var k in links.map.Where(x => x.Value == from).Select(x => x.Key).ToList()) links.map[k] = primary;
                        if (name != primary) links.map[Key(name, _start)] = primary; else links.map.Remove(Key(name, _start));
                        if (from != primary && !moved.Contains(from)) { moved.Add(from); Migrate(from, primary, members, warn); }
                        if (name != from && name != primary && !moved.Contains(name)) { moved.Add(name); Migrate(name, primary, members, warn); }
                    }
                    Save(_dir, links);
                    return "{\"ok\":true,\"primary\":" + JsonSerializer.Serialize(primary) + ",\"copied\":" + moved.Count + "}";
                }
            }
            catch (Exception e)
            {
                warn?.Invoke("Career link failed: " + e.Message);
                return "{\"ok\":false,\"error\":" + JsonSerializer.Serialize(e.Message) + "}";
            }
        }

        /// <summary>Copies one name's archive into the group's (season files, players, positions, finances, past records,
        /// journal lines, report pages). Never over a file the group already has.</summary>
        private static void Migrate(string from, string to, Dictionary<string, Member> members, Action<string> warn)
        {
            var seasons = new HashSet<(string, string)>();
            if (members.TryGetValue(from, out var m)) foreach (var s in m.seasons) seasons.Add(s);
            var fromJournal = SeasonHistory.FilePath(_dir, SeasonHistory.JournalFolder, from, _start, "*", "*");
            var toJournal = SeasonHistory.FilePath(_dir, SeasonHistory.JournalFolder, to, _start, "*", "*");
            var theirLines = SeasonHistory.ReadJournalLines(fromJournal, warn);
            foreach (var j in theirLines) seasons.Add((j.Club, j.Season));
            int copied = 0;
            void Copy(string a, string b)
            {
                if (a == null || b == null || !File.Exists(a) || File.Exists(b)) return;
                DiskWrites.Demand("career link");
                Directory.CreateDirectory(Path.GetDirectoryName(b));
                File.Copy(a, b);
                copied++;
            }
            foreach (var (club, season) in seasons)
            {
                foreach (var folder in new[] { SeasonHistory.SeasonFolder, SeasonHistory.PlayerFolder, SeasonHistory.PositionFolder, "finance-history" })
                    Copy(SeasonHistory.FilePath(_dir, folder, from, _start, club, season), SeasonHistory.FilePath(_dir, folder, to, _start, club, season));
                Copy(SeasonHistory.FilePath(_dir, PastRecords.Folder, from, _start, club, "*"), SeasonHistory.FilePath(_dir, PastRecords.Folder, to, _start, club, "*"));
            }
            if (theirLines.Count > 0) SeasonHistory.MergeJournalLines(toJournal, theirLines, warn);
            // The season review pages, so the report's season menu lists them too.
            try
            {
                string a = ReportFiles.CareerFolder(from, _start), b = ReportFiles.CareerFolder(to, _start);
                if (a != null && b != null && Directory.Exists(Path.Combine(_dir, a)))
                    foreach (var file in Directory.GetFiles(Path.Combine(_dir, a)).Where(f => f.EndsWith(".html", StringComparison.OrdinalIgnoreCase) || f.EndsWith(".md", StringComparison.OrdinalIgnoreCase)))
                        Copy(file, Path.Combine(_dir, b, Path.GetFileName(file)));
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException) { warn?.Invoke("Career link: report pages not copied: " + e.Message); }
            warn?.Invoke($"Career link: {seasons.Count} seasons of \"{from}\" joined \"{to}\" ({copied} files copied).");
        }

        private static LinkFile Load(string directory)
        {
            var path = Path.Combine(directory, FileName);
            try { if (File.Exists(path)) return JsonSerializer.Deserialize<LinkFile>(File.ReadAllText(path)) ?? new LinkFile(); }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException || e is JsonException) { }
            return new LinkFile();
        }

        private static void Save(string directory, LinkFile links)
        {
            DiskWrites.Demand("career links");
            var path = Path.Combine(directory, FileName);
            string temp = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                Directory.CreateDirectory(directory);
                File.WriteAllText(temp, JsonSerializer.Serialize(links));
                File.Move(temp, path, overwrite: true);
            }
            finally { try { File.Delete(temp); } catch (Exception) { } }
        }
    }
}
