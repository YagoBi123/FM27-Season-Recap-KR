using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Text;
using YagobiManager.Core;

namespace YagobiManager.Engine
{
    /// <summary>
    /// What this setup program carries: Yagobi.exe's files and both editions of the mod, put in by the release
    /// workflow as embedded resources (payload\app.zip, basic.zip, ai.zip, manifest.txt, notes.md). A build
    /// without them (a developer build) can only show its screens.
    /// </summary>
    internal static class Payload
    {
        private static Dictionary<string, string> _manifest;

        private static Stream Open(string name)
        {
            return Assembly.GetExecutingAssembly().GetManifestResourceStream("payload/" + name);
        }

        public static bool Has(string name)
        {
            using (var s = Open(name)) return s != null;
        }

        public static bool Complete { get { return Has("app.zip") && Has("basic.zip") && Has("ai.zip"); } }

        private static Dictionary<string, string> Manifest
        {
            get
            {
                if (_manifest != null) return _manifest;
                var map = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                try
                {
                    using (var s = Open("manifest.txt"))
                        if (s != null)
                            using (var r = new StreamReader(s, Encoding.UTF8))
                            {
                                string line;
                                while ((line = r.ReadLine()) != null)
                                {
                                    int eq = line.IndexOf('=');
                                    if (eq > 0) map[line.Substring(0, eq).Trim()] = line.Substring(eq + 1).Trim();
                                }
                            }
                }
                catch (Exception) { }
                return _manifest = map;
            }
        }

        private static string Get(string key)
        {
            string v;
            return Manifest.TryGetValue(key, out v) ? v : null;
        }

        /// <summary>The release this program belongs to ("5.18.1"); the program's own version for a developer build.</summary>
        public static Version Version
        {
            get
            {
                return Releases.ParseVersion(Get("version")) ?? Releases.ParseVersion(Assembly.GetExecutingAssembly().GetName().Version.ToString());
            }
        }

        /// <summary>From v5.19.4 both editions share one number. Before that the basic edition was numbered one lower
        /// (4.19.3 beside 5.19.3), so an older release's number maps down by one for the basic edition.</summary>
        public static Version BasicOf(Version release)
        {
            if (release == null) return null;
            return release >= new Version(5, 19, 4) ? release : new Version(Math.Max(0, release.Major - 1), release.Minor, Math.Max(0, release.Build));
        }

        /// <summary>The mod version of an edition (one number for both editions from v5.19.4).</summary>
        public static Version EditionVersion(Edition e)
        {
            var v = Releases.ParseVersion(Get(e == Edition.Ai ? "ai" : "basic"));
            if (v != null) return v;
            var main = Version;
            return e == Edition.Ai ? main : BasicOf(main);
        }

        public static string Notes
        {
            get
            {
                try
                {
                    using (var s = Open("notes.md"))
                        if (s != null) using (var r = new StreamReader(s, Encoding.UTF8)) return r.ReadToEnd();
                }
                catch (Exception) { }
                return "";
            }
        }

        /// <summary>Unpacks one of the zips into <paramref name="folder"/> (made empty first). Names in the zips are UTF-8.</summary>
        public static void Extract(string name, string folder)
        {
            if (Directory.Exists(folder)) Directory.Delete(folder, true);
            Directory.CreateDirectory(folder);
            string temp = Path.Combine(Path.GetTempPath(), "yagobi-" + Guid.NewGuid().ToString("N") + ".zip");
            try
            {
                using (var s = Open(name))
                {
                    if (s == null) throw new FileNotFoundException("이 설치 프로그램에 " + name + " 파일이 들어 있지 않아요. 릴리스 페이지에서 설치 프로그램을 다시 받아 주세요.");
                    using (var f = File.Create(temp)) s.CopyTo(f);
                }
                ZipFile.ExtractToDirectory(temp, folder, Encoding.UTF8);
            }
            finally
            {
                try { File.Delete(temp); } catch (Exception) { }
            }
            FillShared(folder);
        }

        /// <summary>Name of the list inside ai.zip of the files it leaves out because basic.zip has the same bytes.</summary>
        public const string SharedList = "_from-basic.txt";

        /// <summary>setup-dedup-v1 (12-23, after 7.0.0's setup grew 6.5 MB): build-payload.ps1 keeps a file that is
        /// byte-for-byte the same in both editions only in basic.zip, and ai.zip lists it ("ai path TAB basic path TAB
        /// size", one per line). This puts those files back, so the unpacked folder is the whole edition again. The
        /// release zips the in-app update downloads are not made this way; only this program's own payload is.</summary>
        private static void FillShared(string folder)
        {
            string list = Path.Combine(folder, SharedList);
            if (!File.Exists(list)) return;
            var want = new List<string[]>();
            foreach (var line in File.ReadAllLines(list, Encoding.UTF8))
            {
                var parts = line.Split('\t');
                if (parts.Length >= 3) want.Add(parts);
            }
            string temp = Path.Combine(Path.GetTempPath(), "yagobi-" + Guid.NewGuid().ToString("N") + ".zip");
            try
            {
                using (var s = Open("basic.zip"))
                {
                    if (s == null) throw new FileNotFoundException("이 설치 프로그램에 basic.zip 파일이 들어 있지 않아요. 릴리스 페이지에서 설치 프로그램을 다시 받아 주세요.");
                    using (var f = File.Create(temp)) s.CopyTo(f);
                }
                using (var zip = ZipFile.Open(temp, ZipArchiveMode.Read, Encoding.UTF8))
                {
                    var byName = new Dictionary<string, ZipArchiveEntry>(StringComparer.Ordinal);
                    foreach (var e in zip.Entries) byName[e.FullName.Replace('\\', '/')] = e;
                    string root = Path.GetFullPath(folder).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
                    foreach (var w in want)
                    {
                        ZipArchiveEntry entry;
                        if (!byName.TryGetValue(w[1], out entry) || entry.Length != long.Parse(w[2]))
                            throw new InvalidDataException("설치 파일 안의 " + w[1] + " 이(가) 맞지 않아요. 릴리스 페이지에서 설치 프로그램을 다시 받아 주세요.");
                        string target = Path.GetFullPath(Path.Combine(folder, w[0].Replace('/', Path.DirectorySeparatorChar)));
                        if (!target.StartsWith(root, StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException("bad path " + w[0]);
                        Directory.CreateDirectory(Path.GetDirectoryName(target));
                        entry.ExtractToFile(target, true);
                    }
                }
            }
            finally
            {
                try { File.Delete(temp); } catch (Exception) { }
            }
            File.Delete(list);
        }
    }
}
