using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Security.Cryptography;
using System.Text;

namespace SeasonReview
{
    /// <summary>
    /// fm-face-v2 (jacob 12-24 "글구 선수 얼굴들도 왜 안나오는지모르겠음 … 게임에는있는데"): newgens have no picture in any face pack; FM draws
    /// their face itself. FaceGrab (the plugin side) copies the faces of the men named here into one folder per save, and the artwork uses
    /// them after every face pack. fm-face-v3 (jacob 12-26 "이런선수들은 얼굴 못가져오나"): the men nobody opened in FM too. One folder per save, because FM gives the same newgen ID to different people in different saves.
    /// </summary>
    internal static class FmFaces
    {
        private const int MaxWanted = 3000;
        /// <summary>%LOCALAPPDATA%\Yagobi\fmfaces, set by the plugin; null = off.</summary>
        internal static volatile string Root;
        private static volatile string _folder;
        private static readonly ConcurrentDictionary<uint, byte> Wanted = new();
        private static readonly ConcurrentDictionary<uint, string> Kept = new();
        private static readonly ConcurrentQueue<uint> Order = new();   // the wanted, our own men first
        private static readonly ConcurrentDictionary<uint, byte> Without = new();   // FM has no face for them either
        private static readonly object Gate = new();

        internal static string Folder => _folder;
        internal static bool Any => _folder != null && !Wanted.IsEmpty;
        internal static int Waiting => Wanted.Count;
        internal static bool Wants(uint id) => Wanted.ContainsKey(id);

        /// <summary>The save being read. Another save: its own folder, and nothing wanted from the last one.</summary>
        internal static void Open(string career, string start)
        {
            var root = Root;
            if (root == null) return;
            if (string.IsNullOrWhiteSpace(career)) { lock (Gate) { _folder = null; Forget(); } return; }
            byte[] hash;
            using (var sha = SHA256.Create()) hash = sha.ComputeHash(Encoding.UTF8.GetBytes(career.Trim() + "|" + (start ?? "").Trim()));
            string folder = Path.Combine(root, Convert.ToHexString(hash, 0, 8).ToLowerInvariant());
            lock (Gate)
            {
                if (folder == _folder) return;
                _folder = null; Forget();
                try
                {
                    if (Directory.Exists(folder))
                        foreach (var file in Directory.EnumerateFiles(folder, "*.png"))
                            if (uint.TryParse(Path.GetFileNameWithoutExtension(file), NumberStyles.None, CultureInfo.InvariantCulture, out var id)) Kept[id] = file;
                }
                catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
                _folder = folder;
                foreach (var id in TestIds(root)) if (!Kept.ContainsKey(id) && Wanted.TryAdd(id, 1)) Order.Enqueue(id);
            }
        }

        /// <summary>fm-face-test-v1, for our own PC checks: fmfaces\test-ids.txt ("2002081089" or "2002081000-2002081200" per line) names men whose
        /// face is fetched even when a face pack has them. Their pack picture still wins on every screen. No file (everybody else) = nothing.</summary>
        internal static List<uint> TestIds(string root)
        {
            var ids = new List<uint>();
            try
            {
                string file = Path.Combine(root, "test-ids.txt");
                if (!System.IO.File.Exists(file)) return ids;
                foreach (var line in System.IO.File.ReadLines(file))
                {
                    var ends = line.Split('-');
                    if (!uint.TryParse(ends[0].Trim(), NumberStyles.None, CultureInfo.InvariantCulture, out var from) || from == 0) continue;
                    uint to = from;
                    if (ends.Length > 1 && !uint.TryParse(ends[1].Trim(), NumberStyles.None, CultureInfo.InvariantCulture, out to)) continue;
                    for (ulong id = from; id <= to && ids.Count < 500; id++) ids.Add((uint)id);
                }
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
            return ids;
        }

        private static void Forget() { Wanted.Clear(); Kept.Clear(); Order.Clear(); Without.Clear(); }

        /// <summary>Players no face pack has.</summary>
        internal static void Want(IEnumerable<uint> ids)
        {
            if (_folder == null) return;
            foreach (var id in ids)
                if (id != 0 && !Kept.ContainsKey(id) && !Without.ContainsKey(id) && Wanted.Count < MaxWanted && Wanted.TryAdd(id, 1)) Order.Enqueue(id);
        }

        /// <summary>The next wanted man who can be asked about now; the others go to the back. 0 = nobody among the first few.</summary>
        internal static uint Next(Func<uint, bool> can)
        {
            for (int i = Math.Min(16, Order.Count); i > 0 && Order.TryDequeue(out var id); i--)
            {
                if (!Wanted.ContainsKey(id)) continue;
                if (can(id)) return id;
                Order.Enqueue(id);
            }
            return 0;
        }

        /// <summary>FM shows no face for him either (a real player without a photo): the shirt stays, and he is not asked about again.</summary>
        internal static void None(uint id) { Without[id] = 1; Taken(id); }

        internal static string File(uint id) => Kept.TryGetValue(id, out var file) ? file : null;

        internal static ArtworkImage Image(uint? id) => id is uint key && File(key) is { } file ? ReportArtwork.PackImage(file) : null;

        /// <summary>Not looked for again this session (being saved, or it could not be copied).</summary>
        internal static void Taken(uint id) => Wanted.TryRemove(id, out _);

        /// <summary>Worker thread: writes one face; a save switched meanwhile keeps the file in the folder it was copied for.</summary>
        internal static void Save(string folder, uint id, byte[] png)
        {
            try
            {
                Directory.CreateDirectory(folder);
                string file = Path.Combine(folder, id.ToString(CultureInfo.InvariantCulture) + ".png"), temp = file + ".tmp";
                System.IO.File.WriteAllBytes(temp, png);
                System.IO.File.Move(temp, file, true);
                lock (Gate) if (folder == _folder) Kept[id] = file;
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
        }
    }
}
