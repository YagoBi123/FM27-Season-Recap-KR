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
        private static readonly ConcurrentQueue<uint> Shown = new(), Order = new(), Late = new();   // the wanted: on the page now, newgens (our own men first), real players
        private static readonly ConcurrentDictionary<uint, long> Unread = new();   // men of other clubs the plugin never met, and when that was seen
        private static readonly ConcurrentQueue<uint> Came = new();   // the faces kept since FM was started, in order
        private const byte Ours = 1, Front = 2, Stranger = 3;
        private const int MaxWithOthers = 1200;   // about 60 MB a save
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
                foreach (var id in TestIds(root)) if (!Kept.ContainsKey(id) && Wanted.TryAdd(id, Ours)) Order.Enqueue(id);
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

        private static void Forget() { Wanted.Clear(); Kept.Clear(); Shown.Clear(); Order.Clear(); Late.Clear(); Without.Clear(); Unread.Clear(); LabFaces.OtherSave(); }

        /// <summary>Players no face pack has.</summary>
        internal static void Want(IEnumerable<uint> ids)
        {
            if (_folder == null) return;
            foreach (var id in ids)
                if (id != 0 && !Kept.ContainsKey(id) && !Without.ContainsKey(id) && Wanted.Count < MaxWanted && Wanted.TryAdd(id, Ours)) (IsNewgen(id) ? Order : Late).Enqueue(id);
        }

        /// <summary>FM gives every man it makes itself an ID from two thousand million up. A smaller one is a real player: FM has no face for him.</summary>
        internal static bool IsNewgen(uint id) => id >= 2_000_000_000;

        /// <summary>face-more-v1: he is on the page right now without a picture, so he goes before the rest.</summary>
        internal static void First(uint id) { if (Wanted.TryUpdate(id, Front, Ours)) Shown.Enqueue(id); }

        /// <summary>face-more-v1: a newgen of another club the page shows. True while his face may still come.</summary>
        internal static bool Other(uint id)
        {
            if (_folder == null || !IsNewgen(id) || Kept.ContainsKey(id) || Without.ContainsKey(id)) return false;
            if (Unread.TryGetValue(id, out long since) && Environment.TickCount64 - since < 300_000) return false;
            if (Wanted.ContainsKey(id)) { First(id); return true; }
            if (Kept.Count + Wanted.Count >= MaxWithOthers || !Wanted.TryAdd(id, Stranger)) return false;
            Shown.Enqueue(id);
            return true;
        }

        /// <summary>The next wanted man who can be asked about now: those on the page, then newgens, then real players. The others go to the back
        /// (a man of another club is let go: he comes again when the page shows him again). 0 = nobody among the first few.</summary>
        internal static uint Next(Func<uint, bool> can)
        {
            foreach (var line in new[] { Shown, Order, Late })
                for (int i = Math.Min(16, line.Count); i > 0 && line.TryDequeue(out var id); i--)
                {
                    if (!Wanted.TryGetValue(id, out byte how) || (line != Shown && how != Ours)) continue;   // done, or moved to the front
                    if (can(id)) return id;
                    if (how == Stranger) { Unread[id] = Environment.TickCount64; Taken(id); }
                    else line.Enqueue(id);
                }
            return 0;
        }

        /// <summary>GET /api/faces?n=3 → {"n":5,"ids":[the faces that came after the third],"left":12}: the page puts them in at once.</summary>
        internal static string News(string target)
        {
            int since = 0, at = target?.IndexOf("n=", StringComparison.Ordinal) ?? -1;
            if (at >= 0) int.TryParse(target.Substring(at + 2).Split('&')[0], NumberStyles.None, CultureInfo.InvariantCulture, out since);
            var came = Came.ToArray();
            if (since > came.Length) since = 0;   // FM was started again
            int left = 0;
            foreach (var man in Wanted) if (IsNewgen(man.Key)) left++;
            return "{\"n\":" + came.Length.ToString(CultureInfo.InvariantCulture) + ",\"ids\":[" + string.Join(",", new ArraySegment<uint>(came, since, came.Length - since)) +
                "],\"left\":" + left.ToString(CultureInfo.InvariantCulture) + "}";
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
                lock (Gate) if (folder == _folder) { Kept[id] = file; Came.Enqueue(id); }
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
        }
    }
}
