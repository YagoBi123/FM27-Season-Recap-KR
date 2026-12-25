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
    /// them after every face pack. One folder per save, because FM gives the same newgen ID to different people in different saves.
    /// </summary>
    internal static class FmFaces
    {
        private const int MaxWanted = 3000;
        /// <summary>%LOCALAPPDATA%\Yagobi\fmfaces, set by the plugin; null = off.</summary>
        internal static volatile string Root;
        private static volatile string _folder;
        private static readonly ConcurrentDictionary<uint, byte> Wanted = new();
        private static readonly ConcurrentDictionary<uint, string> Kept = new();
        private static readonly object Gate = new();

        internal static string Folder => _folder;
        internal static bool Any => _folder != null && !Wanted.IsEmpty;
        internal static bool Wants(uint id) => Wanted.ContainsKey(id);

        /// <summary>The save being read. Another save: its own folder, and nothing wanted from the last one.</summary>
        internal static void Open(string career, string start)
        {
            var root = Root;
            if (root == null) return;
            if (string.IsNullOrWhiteSpace(career)) { lock (Gate) { _folder = null; Wanted.Clear(); Kept.Clear(); } return; }
            byte[] hash;
            using (var sha = SHA256.Create()) hash = sha.ComputeHash(Encoding.UTF8.GetBytes(career.Trim() + "|" + (start ?? "").Trim()));
            string folder = Path.Combine(root, Convert.ToHexString(hash, 0, 8).ToLowerInvariant());
            lock (Gate)
            {
                if (folder == _folder) return;
                _folder = null; Wanted.Clear(); Kept.Clear();
                try
                {
                    if (Directory.Exists(folder))
                        foreach (var file in Directory.EnumerateFiles(folder, "*.png"))
                            if (uint.TryParse(Path.GetFileNameWithoutExtension(file), NumberStyles.None, CultureInfo.InvariantCulture, out var id)) Kept[id] = file;
                }
                catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
                _folder = folder;
            }
        }

        /// <summary>Players no face pack has.</summary>
        internal static void Want(IEnumerable<uint> ids)
        {
            if (_folder == null) return;
            foreach (var id in ids)
                if (id != 0 && !Kept.ContainsKey(id) && Wanted.Count < MaxWanted) Wanted[id] = 1;
        }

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
