using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Globalization;
using System.IO;

namespace SeasonReview
{
    /// <summary>
    /// fm-photo-v1 (12-27): the crests FM ships for the clubs it has a licence for. A club no logo pack has is named here, FaceGrab copies its crest
    /// once into fmfaces\clubs (the same for every save), and every place that asks for a club's logo gets it. A club FM only paints a stand-in badge
    /// for (제천) keeps the page's own round one.
    /// </summary>
    internal static class FmLogos
    {
        private const int MaxWanted = 600;
        private static readonly ConcurrentDictionary<uint, string> Kept = new();
        private static readonly ConcurrentDictionary<uint, ArtworkImage> Images = new();
        private static readonly ConcurrentDictionary<uint, byte> Known = new();   // asked for since FM was started, found or not
        private static readonly ConcurrentQueue<uint> Line = new();
        private static readonly object Gate = new();
        private static string _root;

        private static string Folder => FmFaces.Root is { } root ? Path.Combine(root, "clubs") : null;

        internal static bool Any => !Line.IsEmpty;

        /// <summary>Clubs no logo pack has.</summary>
        internal static void Want(IEnumerable<uint> ids)
        {
            if (!Read()) return;
            foreach (var id in ids)
                if (id != 0 && !Kept.ContainsKey(id) && Line.Count < MaxWanted && Known.TryAdd(id, 1)) Line.Enqueue(id);
        }

        private static bool Read()
        {
            string folder = Folder;
            if (folder == null) return false;
            lock (Gate)
            {
                if (folder == _root) return true;
                Kept.Clear(); Images.Clear(); Known.Clear(); Line.Clear();
                try { foreach (var (id, file) in FmFaces.Files(folder)) Kept[id] = file; }
                catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
                _root = folder;
            }
            return true;
        }

        internal static uint Next() => Line.TryDequeue(out var id) ? id : 0;

        internal static ArtworkImage Image(uint id)
        {
            if (Images.TryGetValue(id, out var image)) return image;
            if (!Kept.TryGetValue(id, out var file)) return null;
            image = ReportArtwork.PackImage(file);
            if (image == null) Kept.TryRemove(id, out _); else Images[id] = image;
            return image;
        }

        /// <summary>Worker thread: writes one crest.</summary>
        internal static void Save(uint id, byte[] png)
        {
            string folder = Folder;
            if (folder == null) return;
            try
            {
                Directory.CreateDirectory(folder);
                string file = Path.Combine(folder, id.ToString(CultureInfo.InvariantCulture) + ".png"), temp = file + ".tmp";
                File.WriteAllBytes(temp, png);
                File.Move(temp, file, true);
                Kept[id] = file;
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
        }
    }
}
