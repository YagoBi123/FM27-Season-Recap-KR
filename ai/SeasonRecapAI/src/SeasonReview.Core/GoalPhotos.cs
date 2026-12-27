using System;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;

namespace SeasonReview
{
    /// <summary>
    /// goal-photo-v1 (jacob 12-26 "셋다"): one picture of FM's own match screen at each of our goals. One folder per save, named like the
    /// faces' folder; the newest 240 stay (about 45 MB). GoalShot (plugin side) takes them, the page asks for them by the name in the goal's clip.
    /// </summary>
    internal static class GoalPhotos
    {
        internal const int Keep = 240;
        /// <summary>%LOCALAPPDATA%\Yagobi\goals, set by the plugin; null = off.</summary>
        internal static volatile string Root;

        /// <summary>"3f0c…/20270418-55-1a2b3c4d.jpg" for one goal of the save being played, or null.</summary>
        internal static string Name(string match, string run, string side, string hs, string @as, string clock)
        {
            string save = FmFaces.Folder is { } folder ? Path.GetFileName(folder) : null;
            if (Root == null || string.IsNullOrEmpty(save) || string.IsNullOrEmpty(match)) return null;
            string date = new string((match.Split('|').LastOrDefault() ?? "").Take(10).Where(Digit).ToArray());
            string minute = new string((clock ?? "").TakeWhile(Digit).Take(3).ToArray());
            byte[] hash;
            using (var sha = SHA256.Create()) hash = sha.ComputeHash(Encoding.UTF8.GetBytes(string.Join("|", match, run, side, hs, @as)));
            return save + "/" + (date.Length == 8 ? date : "0") + "-" + (minute.Length == 0 ? "0" : minute) + "-" + Convert.ToHexString(hash, 0, 4).ToLowerInvariant() + ".jpg";
        }

        private static bool Digit(char c) => c is >= '0' and <= '9';

        /// <summary>Only names this class makes: a folder of hex letters and a file of digits, hyphens and hex letters.</summary>
        internal static string File(string name)
        {
            var root = Root; int cut = name?.IndexOf('/') ?? -1;
            if (root == null || cut != 16 || name.Length > 64 || !name.EndsWith(".jpg", StringComparison.Ordinal)) return null;
            for (int i = 0; i < name.Length - 4; i++) if (i != cut && !(name[i] is >= '0' and <= '9' or >= 'a' and <= 'f' || i > cut && name[i] == '-')) return null;
            return Path.Combine(root, name.Substring(0, cut), name.Substring(cut + 1));
        }

        internal static byte[] Read(string name)
        {
            try { return File(name) is { } file && System.IO.File.Exists(file) ? System.IO.File.ReadAllBytes(file) : null; }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return null; }
        }

        /// <summary>Worker thread. Writes the picture, then lets the oldest beyond Keep go. Returns the size in bytes, 0 = not written.</summary>
        internal static int Save(string name, byte[] rgba, int width, int height)
        {
            if (File(name) is not { } file || Blank(rgba, width, height)) return 0;
            var jpg = JpegWriter.Encode(rgba, width, height, 84, flip: true);
            if (jpg == null || IsGone(name)) return 0;
            try
            {
                string folder = Path.GetDirectoryName(file), temp = file + ".tmp";
                Directory.CreateDirectory(folder);
                System.IO.File.WriteAllBytes(temp, jpg);
                System.IO.File.Move(temp, file, true);
                if (IsGone(name)) { System.IO.File.Delete(file); return 0; }   // called off while it was being written
                var held = Held(folder);
                foreach (var old in new DirectoryInfo(folder).GetFiles("*.jpg").Where(f => !held.Contains(f.Name)).OrderByDescending(f => f.LastWriteTimeUtc).Skip(Keep)) old.Delete();
                return jpg.Length;
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return 0; }
        }

        internal const int MaxHeld = 600, MaxHeldBytes = 48 * 1024;
        /// <summary>photo-card-v1: the pictures that became cards, one name a line. They stay when the oldest are let go. The page sends its whole list; false = nothing taken.</summary>
        internal static bool Hold(string names)
        {
            var lines = (names ?? "").Split('\n').Select(n => n.Trim()).Where(n => File(n) != null).Distinct().ToArray();
            if (lines.Length == 0) return false;
            foreach (var save in lines.TakeLast(MaxHeld).GroupBy(n => n.Substring(0, n.IndexOf('/'))))
                try
                {
                    string folder = Path.Combine(Root, save.Key);
                    if (Directory.Exists(folder)) System.IO.File.WriteAllLines(Path.Combine(folder, "cards.txt"), save.Select(n => n.Substring(n.IndexOf('/') + 1)));
                }
                catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return false; }
            return true;
        }
        private static System.Collections.Generic.HashSet<string> Held(string folder)
        {
            string list = Path.Combine(folder, "cards.txt");
            return System.IO.File.Exists(list) ? System.IO.File.ReadLines(list).Take(MaxHeld).ToHashSet() : new System.Collections.Generic.HashSet<string>();
        }

        // This match's pictures, for the dressing-room wall right after it: name and our goals after it. Emptied at the next kick-off.
        private static readonly System.Collections.Generic.List<(string Name, int Ours)> Match = new();
        private static readonly System.Collections.Generic.List<string> Gone = new();
        internal static void NewMatch() { lock (Match) { Match.Clear(); Gone.Clear(); } }
        private static bool IsGone(string name) { lock (Match) return Gone.Contains(name); }

        /// <summary>goal-photo-v2: our goal was called off (offside, VAR) and our score is back at ours: its picture goes, on disk and from the wall.</summary>
        internal static void CallOff(int ours)
        {
            string[] gone;
            lock (Match)
            {
                gone = Match.Where(p => p.Ours > ours).Select(p => p.Name).ToArray();
                Match.RemoveAll(p => p.Ours > ours); Gone.AddRange(gone);
            }
            foreach (var name in gone)
                try { if (File(name) is { } file) System.IO.File.Delete(file); }
                catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
        }
        internal static void Note(string name, int ours) { lock (Match) { Gone.Remove(name); Match.Add((name, ours)); } }

        /// <summary>The goal that decided a win, else our last one; null = no picture of this match on disk.</summary>
        internal static string Best(int theirs)
        {
            (string Name, int Ours)[] all; lock (Match) all = Match.Where(p => File(p.Name) is { } file && System.IO.File.Exists(file)).ToArray();
            return all.Length == 0 ? null : all.FirstOrDefault(p => p.Ours == theirs + 1).Name ?? all[^1].Name;
        }

        /// <summary>The loser's goals in a scene's numbers (h and a, or u and o); -9 when it has no score.</summary>
        internal static int Lost(System.Collections.Generic.IReadOnlyDictionary<string, string> numbers)
        {
            int Of(string key) => numbers.TryGetValue(key, out var text) && int.TryParse(text, out int n) ? n : -9;
            return numbers.ContainsKey("h") ? Math.Min(Of("h"), Of("a")) : Of("o");
        }

        /// <summary>One flat colour all over (a loading screen, a camera that drew nothing) is no picture of a goal.</summary>
        internal static bool Blank(byte[] rgba, int width, int height)
        {
            if (rgba == null || rgba.Length < width * height * 4) return true;
            int low = 255, high = 0, step = Math.Max(1, width * height / 4000);
            for (int i = 0; i < width * height; i += step)
            {
                int light = (rgba[i * 4] * 3 + rgba[i * 4 + 1] * 6 + rgba[i * 4 + 2]) / 10;
                low = Math.Min(low, light); high = Math.Max(high, light);
            }
            return high - low < 24;
        }
    }
}
