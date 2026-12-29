using System;
using System.Collections.Generic;
using System.IO;

namespace SeasonReview
{
    // B alone has no ball index. Limit the fallback to explicit mappings beside the
    // selected competition graphic and in the pack's known ball directories.
    internal sealed partial class ReportArtwork
    {
        private readonly Dictionary<uint, ArtworkImage> _barBalls = new();

        internal ArtworkImage EventBallFile(string name)
        {
            if (string.IsNullOrWhiteSpace(name) || CompId(name) is not uint id) return null;
            lock (_barBalls)
            {
                if (_barBalls.TryGetValue(id, out var cached)) return cached;
                _logoFiles.TryGetValue(id, out var logo);
                var path = TrophyPack.EventBallPath(id, logo, LabFaces.Folders);
                return _barBalls[id] = path != null ? PackImage(path) : null;
            }
        }
    }

    internal static partial class TrophyPack
    {
        // The instance method on artwork wins when the pack already indexes balls.
        internal static ArtworkImage CompBall(this ReportArtwork artwork, string name) => artwork.EventBallFile(name);

        internal static string EventBallPath(uint id, string logo, ArtworkFolders roots)
        {
            var folders = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            void Add(string root)
            {
                if (string.IsNullOrWhiteSpace(root)) return;
                folders.Add(root);
                folders.Add(Path.Combine(root, "balls"));
                folders.Add(Path.Combine(root, "competitions"));
            }
            if (logo != null) Add(Path.GetDirectoryName(logo));
            Add(roots?.LogoPack?.Trim().Trim('"'));
            if (roots?.GameFolders != null)
                foreach (string game in roots.GameFolders)
                    if (!string.IsNullOrWhiteSpace(game)) Add(Path.Combine(game, "graphics"));
            static uint? Ball(string target)
            {
                var p = MappingParts(target);
                return p is { Length: 5 } && p[0] == "graphics" && p[1] == "pictures" &&
                    p[2] is "comp" or "competition" && p[4] is "ball" or "matchball" ? DatabaseId(p[3]) : null;
            }
            var wanted = new HashSet<uint> { id };
            foreach (string dir in folders)
                foreach (var item in ReadMappings(dir, image => Ball(image.Target), wanted, default))
                    return item.File;
            return null;
        }
    }
}