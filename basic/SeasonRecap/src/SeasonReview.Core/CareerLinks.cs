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
            /// <summary>group + "\n" + start → what a link brings: <see cref="Trophies"/> (default), <see cref="Achievements"/>
            /// or <see cref="Records"/>.</summary>
            public Dictionary<string, string> modes { get; set; } = new(StringComparer.Ordinal);
            /// <summary>group + "\n" + start → "club|season" of the seasons copied in from the group's other names.</summary>
            public Dictionary<string, List<string>> imported { get; set; } = new(StringComparer.Ordinal);
            /// <summary>설정 › 지난 기록: "야고비 연결 이전 기록 불러오기". Null until the person answered the dashboard's question:
            /// nothing of the past is read before a yes (jacob 12-03 "불러오기전에 확실히").</summary>
            public bool? pastOn { get; set; }
            /// <summary>cid-gen-v1 (12-08, jacob's new 브래드퍼드 career): save name + "\n" + start → the restart generation
            /// 야고비 found for the save being played ("#r2026-07-13"). FM gives a new game of the same club under the same
            /// manager name the same save name and start, so without it the new career wrote into the old career's
            /// files (league positions every day, season files at the season end). Absent = the first generation.</summary>
            public Dictionary<string, string> gens { get; set; } = new(StringComparer.Ordinal);
        }
        /// <summary>cid-gen-v1: the archive folder (set by the plugin at start), so <see cref="GenOf"/> works before the first read.</summary>
        public static string Root;
        private static Dictionary<string, string> _gens;
        /// <summary>cid-gen-v1: the restart generation of this save ("" for the first). Cached; never throws.</summary>
        public static string GenOf(string save, string start)
        {
            try
            {
                if (save == null || start == null) return "";
                lock (Gate)
                {
                    if (_gens == null) { var dir = _dir ?? Root; if (dir == null) return ""; _gens = Load(dir).gens ?? new Dictionary<string, string>(StringComparer.Ordinal); }
                    return _gens.TryGetValue(Key(save, start), out var g) && IsGen(g) ? g : "";
                }
            }
            catch (Exception) { return ""; }
        }
        /// <summary>"#r2026-07-13" / "#o…": the same club started again. "#c1a2b3c" (cid-club-v2): a new game of ANOTHER club that FM still
        /// gave the last save's name and start (PC 12-26: a new 서울 이랜드 game after Birmingham), so the season journal, which is
        /// kept per name and start only, is not shared.</summary>
        internal const string GenPattern = @"#(?:[ro]\d{4}-\d\d-\d\d|c[0-9a-f]{6})";
        private static bool IsGen(string g) => g != null && System.Text.RegularExpressions.Regex.IsMatch(g, "^" + GenPattern + "$");
        /// <summary>cid-gen-v1: a name without its restart generation.</summary>
        internal static string BaseName(string name) => name == null ? null : System.Text.RegularExpressions.Regex.Replace(name, GenPattern + "$", "");
        /// <summary>Records + trophy room join; achievements, level and Y코인 start fresh (the default).</summary>
        public const string Trophies = "trophies";
        /// <summary>Achievements and level join too (shown as earned in the other save; never Y코인).</summary>
        public const string Achievements = "achievements";
        /// <summary>Only the records (season reviews, chronicle, legends, transfers); trophies and achievements start fresh.</summary>
        public const string Records = "records";
        private static string Mode(string m) => m == Achievements || m == Records ? m : Trophies;
        internal sealed class Member { public string name, start; public HashSet<string> clubs = new(StringComparer.Ordinal); public List<(string Club, string Season)> seasons = new(); }
        internal sealed class Candidate { public string name, clubs, first, last; public int n; }

        private static readonly object Gate = new();
        private static string _dir, _statePath, _save, _start, _club, _season;

        private static string Key(string name, string start) => name + "\n" + start;
        // The same primary name can belong to independent careers on different start dates.
        private static IEnumerable<string> GroupKeys(LinkFile links, string primary, string start)
        {
            string suffix = "\n" + start;
            return links.map.Where(x => x.Value == primary && x.Key.EndsWith(suffix, StringComparison.Ordinal)).Select(x => x.Key);
        }
        /// <summary>The year in the game's start date ("잉글랜드 - 2026년/7월/13일", "2026-07-01").</summary>
        internal static int? StartYear(string start)
        {
            var m = start == null ? null : System.Text.RegularExpressions.Regex.Match(start, @"(19|20)\d\d");
            return m != null && m.Success ? int.Parse(m.Value, System.Globalization.CultureInfo.InvariantCulture) : (int?)null;
        }
        private static int SeasonYearOf(string season) =>
            season != null && season.Length >= 4 && int.TryParse(season.Substring(0, 4), out var y) ? y : 0;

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
                    if (JoinCopy(links, directory, statePath, d)) Save(directory, links);   // cid-chain-v1
                    PastRecords.Enabled = links.pastOn == true;
                    d.PastAsk = links.pastOn == null && StartYear(d.CareerStart) is int sy && SeasonYearOf(d.Season) > sy;
                    if (links.map.TryGetValue(Key(d.SaveName, d.CareerStart), out var primary) && !string.IsNullOrEmpty(primary)) d.Career = primary;
                    _gens = links.gens ?? new Dictionary<string, string>(StringComparer.Ordinal);
                    if (links.gens != null && links.gens.TryGetValue(Key(d.SaveName, d.CareerStart), out var gen) && IsGen(gen)) d.Career += gen;   // cid-gen-v1
                    var group = Key(d.Career, d.CareerStart);
                    if (links.imported.TryGetValue(group, out var seasons) && seasons.Count > 0)
                    {
                        d.LinkMode = Mode(links.modes.TryGetValue(group, out var m) ? m : null);
                        d.ImportedSeasons = new HashSet<string>(seasons, StringComparer.Ordinal);
                        d.LinkMembers = GroupKeys(links, d.Career, d.CareerStart)
                            .Select(k => k.Substring(0, k.Length - d.CareerStart.Length - 1)).Append(d.Career)
                            .Where(n => n != d.SaveName).Distinct().OrderBy(n => n, StringComparer.Ordinal).ToList();
                    }
                    d.LinkCandidates = Candidates(links, d.SaveName, d.Career, d.CareerStart, d.Club);
                }
            }
            catch (Exception e) { warn?.Invoke("Career links: " + e.Message); }
        }

        private static readonly System.Text.RegularExpressions.Regex CopySuffix =
            new(@"\s*(\(v?\d+\)|-\s*(copy|복사본))\s*$", System.Text.RegularExpressions.RegexOptions.IgnoreCase);

        /// <summary>cid-chain-v1: the same name without its last copy mark ("… (v02) (v02)" → "… (v02)"), or null when it has
        /// none. The game keeps the name in quotes. The same rule as careerAlias in live/app.js.</summary>
        internal static string WithoutCopyMark(string name)
        {
            if (string.IsNullOrEmpty(name)) return null;
            bool quoted = name.Length > 2 && name[0] == '"' && name[^1] == '"';
            string inner = quoted ? name.Substring(1, name.Length - 2) : name, cut = CopySuffix.Replace(inner, "");
            return cut.Length == 0 || cut == inner ? null : quoted ? "\"" + cut + "\"" : cut;
        }

        /// <summary>cid-chain-v1 (PC 12-23): the game's own "(v02)" copies pile up ("… (v02) (v02)") and every new name started an
        /// empty archive. A name with nothing of its own joins the nearest shorter name that has records, same start only.
        /// Nothing is copied or merged; a name that already has records keeps them. True when the map changed.</summary>
        private static bool JoinCopy(LinkFile links, string directory, string statePath, SeasonData d)
        {
            string name = d.SaveName, start = d.CareerStart;
            if (d.Club == null || d.Season == null || links.map.ContainsKey(Key(name, start)) || WithoutCopyMark(name) == null) return false;
            var members = Members(statePath).Where(m => m.start == start).Select(m => m.name).ToHashSet(StringComparer.Ordinal);
            bool Known(string n) => members.Contains(n) || HasFiles(directory, n, start, d.Club, d.Season);
            if (Known(name)) return false;
            string parent = name;
            for (int hop = 0; hop < 20 && (parent = WithoutCopyMark(parent)) != null; hop++)
            {
                bool linked = links.map.TryGetValue(Key(parent, start), out var primary) && !string.IsNullOrEmpty(primary);
                if (!linked && !Known(parent)) continue;
                if (!linked) primary = parent;
                if (primary == name || links.declined.Contains(name + "\n" + start + "\n" + primary)) return false;
                links.map[Key(name, start)] = primary;
                if (links.gens != null && !links.gens.ContainsKey(Key(name, start)) && links.gens.TryGetValue(Key(parent, start), out var gen) && IsGen(gen))
                    links.gens[Key(name, start)] = gen;
                return true;
            }
            return false;
        }

        private static bool HasFiles(string directory, string name, string start, string club, string season)
        {
            bool Has(string folder, string c, string s) =>
                SeasonHistory.FilePath(directory, folder, name, start, c, s) is string path && File.Exists(path);
            string before = FinanceHistory.PreviousSeason(season);
            return Has(SeasonHistory.JournalFolder, "*", "*") || Has(SeasonHistory.PositionFolder, club, season)
                || Has(SeasonHistory.SeasonFolder, club, season) || before != null && Has(SeasonHistory.SeasonFolder, club, before);
        }

        /// <summary>After the journal and the past seasons are read: what the seasons copied in from linked save names may
        /// count for. Records always; the trophy room unless <see cref="Records"/>; badges, level and achievements only with
        /// <see cref="Achievements"/>. Only in memory: the files keep everything, so the choice can change later.</summary>
        public static void Shape(SeasonData d)
        {
            if (d?.ImportedSeasons == null || d.ImportedSeasons.Count == 0) return;
            bool keepBadges = d.LinkMode == Achievements, keepTrophies = d.LinkMode != Records;
            foreach (var j in d.CareerJournal)
            {
                if (j == null || !d.ImportedSeasons.Contains(j.Club + "|" + j.Season)) continue;
                j.Imported = true;
                if (!keepBadges) { j.BadgeScore = null; j.BestBadge = null; j.Legends = null; j.Golds = null; }
                if (!keepTrophies) { j.Titles = new List<string>(); j.TitleIds = null; j.Champion = false; }
            }
            foreach (var p in d.PastSeasons)
            {
                if (p == null || !d.ImportedSeasons.Contains(d.Club + "|" + p.Season)) continue;
                if (!keepBadges) { p.Badges = null; p.BadgeTiers = null; }
                if (!keepTrophies) p.Titles = null;
            }
        }

        /// <summary>The archive name a save writes to (its group's when linked). Never throws.</summary>
        public static string GroupOf(string directory, string save, string start)
        {
            try
            {
                if (directory == null || save == null || start == null) return save;
                lock (Gate)
                {
                    var links = Load(directory);
                    string g = links.gens != null && links.gens.TryGetValue(Key(save, start), out var x) && IsGen(x) ? x : "";   // cid-gen-v1
                    return (links.map.TryGetValue(Key(save, start), out var p) && !string.IsNullOrEmpty(p) ? p : save) + g;
                }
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
                if (BaseName(m.name) == BaseName(save)) continue; // cid-gen-v1: a restart of the same name is another career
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
                    if (action == "past")
                    {
                        bool on = !doc.RootElement.TryGetProperty("on", out var po) || po.ValueKind != JsonValueKind.False;
                        links.pastOn = on; PastRecords.Enabled = on;
                        Save(_dir, links);
                        return "{\"ok\":true,\"past\":" + (on ? "true" : "false") + "}";
                    }
                    if (action == "gen")
                    {
                        // cid-gen-v1: 야고비 tells which restart generation of this save is loaded ("" = the first one).
                        string g = doc.RootElement.TryGetProperty("gen", out var ge) ? ge.GetString() ?? "" : "";
                        if (g != "" && !IsGen(g)) return "{\"ok\":false,\"error\":\"bad gen\"}";
                        links.gens ??= new Dictionary<string, string>(StringComparer.Ordinal);
                        string had = links.gens.TryGetValue(Key(_save, _start), out var h) ? h : "";
                        if (had != g)
                        {
                            if (g == "") links.gens.Remove(Key(_save, _start)); else links.gens[Key(_save, _start)] = g;
                            Save(_dir, links);
                            warn?.Invoke($"Career generation: \"{_save}\" now files under \"{_save}{g}\".");
                        }
                        _gens = links.gens;
                        return "{\"ok\":true,\"gen\":" + JsonSerializer.Serialize(g) + "}";
                    }
                    if (action == "unlink")
                    {
                        // cid-chain-v1: a copy taken out by the person is not put back by its name.
                        if (links.map.TryGetValue(Key(_save, _start), out var left) && !links.declined.Contains(_save + "\n" + _start + "\n" + left))
                            links.declined.Add(_save + "\n" + _start + "\n" + left);
                        links.map.Remove(Key(_save, _start));
                        Save(_dir, links);
                        return "{\"ok\":true}";
                    }
                    if (action == "mode")
                    {
                        string mode = doc.RootElement.TryGetProperty("mode", out var mm) ? Mode(mm.GetString()) : Trophies;
                        links.modes[Key(links.map.TryGetValue(Key(_save, _start), out var g) ? g : _save, _start)] = mode;
                        Save(_dir, links);
                        return "{\"ok\":true,\"mode\":" + JsonSerializer.Serialize(mode) + "}";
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
                    string linkMode = Mode(doc.RootElement.TryGetProperty("mode", out var lm) ? lm.GetString() : null);
                    var moved = new List<string>();
                    var importedNow = new HashSet<string>(StringComparer.Ordinal);
                    foreach (var name in names.Append(_save).Distinct())
                    {
                        string from = Group(name);
                        foreach (var k in GroupKeys(links, from, _start).ToList()) links.map[k] = primary;
                        if (name != primary) links.map[Key(name, _start)] = primary; else links.map.Remove(Key(name, _start));
                        if (from != primary && !moved.Contains(from))
                        {
                            moved.Add(from);
                            importedNow.UnionWith(Migrate(from, primary, members, warn));
                            // What the old group had imported, and its choice, follow it.
                            if (links.imported.TryGetValue(Key(from, _start), out var had)) { importedNow.UnionWith(had); links.imported.Remove(Key(from, _start)); }
                            links.modes.Remove(Key(from, _start));
                        }
                        if (name != from && name != primary && !moved.Contains(name)) { moved.Add(name); importedNow.UnionWith(Migrate(name, primary, members, warn)); }
                    }
                    var pk = Key(primary, _start);
                    if (!links.imported.TryGetValue(pk, out var list)) links.imported[pk] = list = new List<string>();
                    // A season the primary name played itself is its own, not imported.
                    var own = members.TryGetValue(primary, out var pm) ? new HashSet<string>(pm.seasons.Select(x => x.Club + "|" + x.Season), StringComparer.Ordinal) : new HashSet<string>(StringComparer.Ordinal);
                    foreach (var k in importedNow.Where(k => !own.Contains(k) && !list.Contains(k)).OrderBy(k => k, StringComparer.Ordinal)) list.Add(k);
                    links.modes[pk] = linkMode;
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
        private static HashSet<string> Migrate(string from, string to, Dictionary<string, Member> members, Action<string> warn)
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
            return new HashSet<string>(seasons.Select(x => x.Item1 + "|" + x.Item2), StringComparer.Ordinal);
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
