using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

namespace SeasonReview
{
    /// <summary>
    /// lab-face-v1 (jacob 12-22 "다른팀 선수는 이미지 못불러오나? 그래픽팩에있을텐데"): faces of players who are not ours, for the
    /// 데이터 랩 league cards. The artwork load only looks up our own squad, transfers and scouting lists, so the page asks here for
    /// the ids it is about to show. One walk of the face packs per ask (off the game thread, never during a match, 20 s at most);
    /// what was found (or not) is remembered until FM closes, and a picture is decoded only when its image is requested.
    /// </summary>
    internal static class LabFaces
    {
        /// <summary>Where the packs are. Set at every artwork load (ReportArtwork.Load).</summary>
        internal static volatile ArtworkFolders Folders;

        private const int MaxIds = 600, MaxPictures = 300, MaxAsk = 300, Pixels = 160;
        private static readonly ConcurrentDictionary<uint, string> Files = new();   // "" = looked for, no picture
        private static readonly ConcurrentDictionary<uint, byte[]> Pictures = new();
        private static readonly ConcurrentDictionary<uint, byte> Wanted = new();
        private static readonly ConcurrentDictionary<uint, ArtworkImage> Images = new();   // the men of the match being played
        private static readonly object Gate = new();
        private static string _packs;
        private static DateTime _missesFrom = DateTime.UtcNow;
        private static int _busy;

        private static string PackKey(ArtworkFolders f) => (f.FacePack ?? "") + "|" + string.Join("|", f.GameFolders ?? Array.Empty<string>());

        /// <summary>GET /api/lab/faces?ids=1,2,3 → {"have":[ids with a picture],"busy":true while a look-up is still running}.</summary>
        public static string Ask(string target)
        {
            var have = new List<uint>();
            bool busy = false;
            try
            {
                var folders = Folders;
                if (folders == null) return "{\"have\":[],\"busy\":false}";
                Freshen(folders);
                bool match = LiveHub.MatchOn;
                int at = target.IndexOf("ids=", StringComparison.Ordinal), count = 0;
                if (at >= 0)
                    foreach (var part in target.Substring(at + 4).Split('&')[0].Split(','))
                    {
                        if (++count > MaxAsk) break;
                        if (!uint.TryParse(part, NumberStyles.None, CultureInfo.InvariantCulture, out var id) || id == 0) continue;
                        if (Files.TryGetValue(id, out var file))
                        {
                            if (file.Length > 0 || FmFaces.File(id) != null) have.Add(id);
                            else if (FmFaces.Other(id) && !match) busy = true;   // face-more-v1: no pack has him, FM may
                        }
                        else if (!match && Files.Count + Wanted.Count < MaxIds) Wanted[id] = 1;
                    }
                if (!match && !Wanted.IsEmpty)
                {
                    busy = true;
                    if (Interlocked.CompareExchange(ref _busy, 1, 0) == 0) Task.Run(() => Work(folders));
                }
            }
            catch (Exception) { busy = false; }
            var json = new StringBuilder("{\"have\":[");
            for (int i = 0; i < have.Count; i++) json.Append(i > 0 ? "," : "").Append(have[i].ToString(CultureInfo.InvariantCulture));
            return json.Append("],\"busy\":").Append(busy ? "true" : "false").Append('}').ToString();
        }

        private static void Freshen(ArtworkFolders folders)
        {
            lock (Gate)
            {
                string key = PackKey(folders);
                if (key != _packs) { _packs = key; Files.Clear(); Pictures.Clear(); Images.Clear(); Wanted.Clear(); _missesFrom = DateTime.UtcNow; }
                // A pack added while FM runs: forget the "no picture" answers now and then.
                else if (DateTime.UtcNow - _missesFrom > TimeSpan.FromMinutes(30))
                {
                    _missesFrom = DateTime.UtcNow;
                    foreach (var miss in Files.Where(f => f.Value.Length == 0).Select(f => f.Key).ToArray()) Files.TryRemove(miss, out _);
                }
            }
        }

        /// <summary>
        /// pair-face-v1 (jacob 12-23 "거기 계속 얼굴들이 안 나와", "상대팀인데"): finds the photos of one opposing side. Asked once, when its
        /// men are first known at the start of a match, so this is the one walk that may run while a match is on. False: the packs' place
        /// is not known yet, ask again later.
        /// </summary>
        internal static bool Find(IEnumerable<uint> ids)
        {
            var folders = Folders;
            if (folders == null) return false;
            Freshen(folders);
            bool any = false;
            foreach (var id in ids)
                if (id != 0 && !Files.ContainsKey(id)) { Wanted[id] = 1; any = true; }
            if (any && Interlocked.CompareExchange(ref _busy, 1, 0) == 0) Task.Run(() => Work(folders));
            return true;
        }

        internal static bool Has(uint id) => Files.TryGetValue(id, out var file) && (file.Length > 0 || FmFaces.File(id) != null);
        /// <summary>Another save: its newgens have the IDs of the last one's.</summary>
        internal static void OtherSave() { Pictures.Clear(); Images.Clear(); }
        internal static bool Looked(uint id) => Files.ContainsKey(id);

        /// <summary>The photo of a man <see cref="Find"/> was asked for, or null while it is looked for and when no pack has it.</summary>
        internal static ArtworkImage Image(uint id)
        {
            if (Images.TryGetValue(id, out var image)) return image;
            if (!Files.TryGetValue(id, out var file)) return null;
            if (file.Length > 0 && (image = ReportArtwork.PackImage(file)) == null) Files[id] = "";
            if (image == null && (image = FmFaces.Image(id)) == null) return null;
            if (Images.Count >= MaxPictures) Images.Clear();
            return Images[id] = image;
        }

        // Worker thread: System.* and SeasonReview.Core only, nothing of the game.
        private static void Work(ArtworkFolders folders)
        {
            try
            {
                for (int round = 0; round < 4 && !Wanted.IsEmpty; round++)
                {
                    Thread.Sleep(350);   // the page asks in a few requests: take them in one walk
                    var ids = Wanted.Keys.ToArray();
                    Dictionary<uint, string> found;
                    using (var limit = new CancellationTokenSource(TimeSpan.FromSeconds(20)))
                    {
                        try { found = TrophyPack.LocateFaces(ids, folders.GameFolders ?? Array.Empty<string>(), limit.Token, null, folders.FacePack); }
                        catch (OperationCanceledException) { foreach (var id in ids) Wanted.TryRemove(id, out _); return; }   // too slow: asked again on a later visit
                    }
                    foreach (var id in ids)
                    {
                        Files[id] = found.TryGetValue(id, out var file) && !string.IsNullOrEmpty(file) ? file : "";
                        Wanted.TryRemove(id, out _);
                        if (Files[id].Length == 0) FmFaces.Other(id);   // face-more-v1: FM's own face, once no match is on
                    }
                }
            }
            catch (Exception) { Wanted.Clear(); }
            finally { Interlocked.Exchange(ref _busy, 0); }
        }

        /// <summary>GET /img/pface/{id}: the face as a small PNG, or null when no pack has it (or it was never asked for).</summary>
        public static byte[] Png(uint id)
        {
            if (Pictures.TryGetValue(id, out var cached)) return cached;
            if (!Files.TryGetValue(id, out var file)) return null;
            if (file.Length == 0 && (file = FmFaces.File(id)) == null) return null;
            byte[] png = null;
            try
            {
                var bytes = ReportArtwork.PackPicture(file);
                if (bytes != null && bytes.Length > 0)
                {
                    try { LiveHub.PictureDecoder(); } catch (Exception) { }
                    png = ArtworkPixels.SmallPng(bytes, Pixels);
                }
            }
            catch (Exception) { png = null; }
            if (png == null) Files[id] = "";   // unreadable: the page shows the crest
            else if (Pictures.Count < MaxPictures) Pictures[id] = png;
            return png;
        }
    }
}
