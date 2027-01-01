using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Threading;
using System.Xml;

namespace SeasonReview
{
    internal static partial class TrophyPack
    {
        // Database IDs for common competitions, used when the game's ID binding is absent.
        private static readonly Dictionary<string, uint> KnownIds = new(StringComparer.OrdinalIgnoreCase)
        {
            ["PremierLeague"] = 11, ["EnglishPremierLeague"] = 11, ["프리미어리그"] = 11, ["잉글랜드프리미어리그"] = 11,
            ["CarabaoCup"] = 1301427, ["카라바오컵"] = 1301427,
            ["EFLLeagueCup"] = 1301427, ["EnglishLeagueCup"] = 1301427, ["잉글랜드리그컵"] = 1301427,
            ["EnglishFACup"] = 1301426, ["잉글랜드FA컵"] = 1301426,
            ["EmiratesFACup"] = 1301426, ["에미레이츠FA컵"] = 1301426,
            ["EnglishCommunityShield"] = 1301428, ["FACommunityShield"] = 1301428, ["잉글랜드FA커뮤니티실드"] = 1301428,
            ["UEFAChampionsLeague"] = 1301394, ["UEFA챔피언스리그"] = 1301394,
            ["UEFAEuropaLeague"] = 1301396, ["UEFA유로파리그"] = 1301396,
            ["UEFAConferenceLeague"] = 31051584, ["UEFA컨퍼런스리그"] = 31051584,
            // The English pyramid (FM's competition ids), so trophies of past seasons find their picture too.
            // FM27's Korean names with the sponsor (spaces are dropped before the lookup).
            ["스카이벳챔피언십"] = 12, ["스카이벳리그원"] = 13, ["스카이벳리그1"] = 13, ["스카이벳리그투"] = 14, ["스카이벳리그2"] = 14,
            ["EFLChampionship"] = 12, ["SkyBetChampionship"] = 12, ["EnglishChampionship"] = 12, ["EFL챔피언십"] = 12, ["잉글랜드챔피언십"] = 12,
            ["EFLLeagueOne"] = 13, ["EFLLeague1"] = 13, ["SkyBetLeagueOne"] = 13, ["SkyBetLeague1"] = 13, ["EnglishLeagueOne"] = 13, ["EFL리그원"] = 13, ["EFL리그1"] = 13,
            ["EFLLeagueTwo"] = 14, ["EFLLeague2"] = 14, ["SkyBetLeagueTwo"] = 14, ["SkyBetLeague2"] = 14, ["EnglishLeagueTwo"] = 14, ["EFL리그투"] = 14, ["EFL리그2"] = 14,
            ["EFLTrophy"] = 1301429, ["FootballLeagueTrophy"] = 1301429, ["VertuTrophy"] = 1301429, ["EFL트로피"] = 1301429,
            ["NationalLeague"] = 109201, ["VanaramaNationalLeague"] = 109201, ["EnglishNationalLeague"] = 109201, ["내셔널리그"] = 109201,
            ["EFLCup"] = 1301427, ["EFL컵"] = 1301427, ["리그컵"] = 1301427,
            ["CommunityShield"] = 1301428, ["CharityShield"] = 1301428, ["채리티쉴드"] = 1301428, ["채리티실드"] = 1301428, ["커뮤니티쉴드"] = 1301428, ["커뮤니티실드"] = 1301428, ["FA커뮤니티실드"] = 1301428,
            // Other top leagues whose ids are confirmed. Any other competition is learned from the game
            // when it is played (its id is kept with the title in the career journal).
            ["Ligue1"] = 16, ["리그앙"] = 16, ["프랑스리그앙"] = 16, ["Ligue2"] = 17, ["리그되"] = 17, ["프랑스리그되"] = 17,
            ["Bundesliga"] = 22, ["분데스리가"] = 22, ["독일분데스리가"] = 22,
            // comp-find-v1: the rest of the competition set, each id read from a logo pack's picture of that id. The German
            // super cup has no confirmed id, so it waits for the game's own.
            ["잉글리시프리미어리그"] = 11, ["잉글리쉬프리미어리그"] = 11, ["EPL"] = 11,
            ["LaLiga"] = 67, ["LaLigaEASports"] = 67, ["SpanishFirstDivision"] = 67, ["라리가"] = 67, ["라리가EA스포츠"] = 67, ["스페인라리가"] = 67,
            ["SerieA"] = 32, ["SerieAEnilive"] = 32, ["SerieATIM"] = 32, ["ItalianSerieA"] = 32, ["세리에A"] = 32, ["이탈리아세리에A"] = 32,
            ["CopadelRey"] = 1301422, ["SpanishCup"] = 1301422, ["코파델레이"] = 1301422, ["스페인코파델레이"] = 1301422, ["스페인국왕컵"] = 1301422, ["국왕컵"] = 1301422,
            ["DFBPokal"] = 1301410, ["GermanCup"] = 1301410, ["DFB포칼"] = 1301410, ["독일컵"] = 1301410, ["독일DFB포칼"] = 1301410,
            ["CoppaItalia"] = 1301412, ["CoppaItaliaFrecciarossa"] = 1301412, ["ItalianCup"] = 1301412, ["코파이탈리아"] = 1301412, ["이탈리아컵"] = 1301412,
            ["SupercopadeEspaña"] = 1301423, ["SupercopadeEspana"] = 1301423, ["SpanishSuperCup"] = 1301423,
            ["수페르코파데에스파냐"] = 1301423, ["스페인슈퍼컵"] = 1301423,
            ["SupercoppaItaliana"] = 1301414, ["EASportsFCSupercup"] = 1301414, ["ItalianSuperCup"] = 1301414,
            ["수페르코파이탈리아나"] = 1301414, ["이탈리아슈퍼컵"] = 1301414,
            ["ChampionsLeague"] = 1301394, ["챔피언스리그"] = 1301394, ["EuropaLeague"] = 1301396, ["유로파리그"] = 1301396,
            ["ConferenceLeague"] = 31051584, ["컨퍼런스리그"] = 31051584,
        };

        /// <summary>comp-find-v1: the competitions of the big set. Their logos are noted while the packs are read anyway, so a
        /// competition entered later in the season has its logo without another search.</summary>
        public static readonly uint[] SetIds = { 11, 67, 22, 32, 1301394, 1301396, 31051584, 1301426, 1301427, 1301422, 1301410, 1301412, 1301428, 1301423, 1301414 };

        public static uint? KnownId(string name, string division)
        {
            if (string.IsNullOrWhiteSpace(name)) return null;
            var normalized = Normalize(name);
            if (KnownIds.TryGetValue(normalized, out var id)) return id;
            if ((normalized.Equals("FACup", StringComparison.OrdinalIgnoreCase) ||
                normalized.Equals("FA컵", StringComparison.OrdinalIgnoreCase)) &&
                KnownIds.TryGetValue(Normalize(division), out var league) && (league is >= 11 and <= 14 || league == 109201))
                return 1301426;
            return null;
        }

        public static uint? KnownClubId(string name) => Normalize(name).ToLowerInvariant() switch
        {
            "tottenham" or "tottenhamhotspur" or "tottenhamhotspurfc" or "spurs" or
                "토트넘" or "토트넘홋스퍼" or "토트넘핫스퍼" or "토트넘홋스퍼fc" => 728,
            _ => null,
        };

        /// <summary>When two packs have the same picture, the one in the folder that sorts last wins (as in FM26/FM27).</summary>
        public static bool ReverseOrder = true;

        internal static string Normalize(string name) => string.Concat((name ?? "").Where(char.IsLetterOrDigit));

        public static Dictionary<uint, string> Locate(IEnumerable<uint> ids, IEnumerable<string> userData, string explicitFolder,
            CancellationToken cancellation = default)
        {
            var wanted = ids.ToHashSet();
            var found = new Dictionary<uint, string>();
            if (wanted.Count == 0) return found;
            var roots = new List<(string Folder, bool TrophyFolder, bool Skins)>();
            if (!string.IsNullOrWhiteSpace(explicitFolder))
                roots.Add((explicitFolder.Trim().Trim('"'), true, false));
            foreach (var location in userData.Where(path => !string.IsNullOrWhiteSpace(path)).Distinct(StringComparer.OrdinalIgnoreCase))
            {
                roots.Add((Path.Combine(location, "Trophies"), true, false));
                roots.Add((Path.Combine(location, "graphics"), false, false));
                roots.Add((Path.Combine(location, "skins"), false, true));
            }

            foreach (var root in roots)
            {
                foreach (var folder in Folders(root.Folder, root.TrophyFolder, root.Skins, cancellation))
                {
                    if (!root.Skins || folder.TrophyFolder)
                        foreach (var (id, file) in ReadMappings(folder.Path, image => TrophyMappingId(image.Target, folder.TrophyFolder ||
                                     Path.GetFileName(image.Source).StartsWith("trophy_", StringComparison.OrdinalIgnoreCase)), wanted, cancellation))
                            found.TryAdd(id, file);
                    if (folder.TrophyFolder)
                    {
                        foreach (uint id in wanted.Where(id => !found.ContainsKey(id)))
                        {
                            string stem = id.ToString(CultureInfo.InvariantCulture);
                            var file = ImagePath(folder.Path, "trophy_" + stem) ?? ImagePath(folder.Path, stem);
                            if (file != null) found[id] = file;
                        }
                    }
                    if (found.Count == wanted.Count) return found;
                }
            }
            return found;
        }

        /// <param name="own">The manager's club. Every pack is read for it, and when several packs have its
        /// logo the picture file changed most recently wins (a logo the person has just replaced), unless the
        /// folder set in the settings has one.</param>
        public static Dictionary<uint, string> LocateCrests(IEnumerable<uint> ids, IEnumerable<string> userData, string explicitFolder,
            CancellationToken cancellation = default, uint? own = null, Action<string> trace = null)
        {
            var ownFiles = new List<string>();
            var roots = new List<string>();
            string custom = explicitFolder?.Trim().Trim('"');
            if (!string.IsNullOrWhiteSpace(custom)) roots.Add(custom);
            foreach (var location in userData.Where(path => !string.IsNullOrWhiteSpace(path)).Distinct(StringComparer.OrdinalIgnoreCase))
            {
                roots.Add(Path.Combine(location, "graphics"));
                roots.Add(Path.Combine(location, "logos"));
                roots.Add(Path.Combine(location, "skins"));
            }

            var wanted = ids.ToHashSet();
            var found = new Dictionary<uint, string>();
            if (wanted.Count == 0) return found;
            foreach (var root in roots)
            {
                foreach (var folder in Folders(root, false, Path.GetFileName(root).Equals("skins", StringComparison.OrdinalIgnoreCase), cancellation))
                {
                    foreach (var (id, file) in ReadMappings(folder.Path, image => ClubMappingId(image.Target), wanted, cancellation))
                    {
                        if (own is uint mine && id == mine)
                        {
                            // Stays wanted, so that every pack is read for it.
                            found.TryAdd(id, file);
                            if (!ownFiles.Contains(file, StringComparer.OrdinalIgnoreCase)) ownFiles.Add(file);
                        }
                        else if (found.TryAdd(id, file)) wanted.Remove(id);
                    }
                    if (string.Equals(root, custom, StringComparison.OrdinalIgnoreCase) && !FaceFolderInside(custom, folder.Path))
                        foreach (uint id in wanted.ToArray())
                            if (ImagePath(folder.Path, id.ToString(CultureInfo.InvariantCulture)) is string loose)
                            {
                                if (own is uint mine && id == mine)
                                {
                                    found.TryAdd(id, loose);
                                    if (!ownFiles.Contains(loose, StringComparer.OrdinalIgnoreCase)) ownFiles.Add(loose);
                                    continue;
                                }
                                found[id] = loose;
                                wanted.Remove(id);
                            }
                    if (wanted.Count == 0) return found;
                }
            }
            if (own is uint club && ownFiles.Count > 1)
            {
                string pick = string.IsNullOrWhiteSpace(custom) ? null
                    : ownFiles.FirstOrDefault(file => file.StartsWith(custom, StringComparison.OrdinalIgnoreCase));
                bool fromSettings = pick != null;
                pick ??= ownFiles.OrderByDescending(ChangedAt).First();
                found[club] = pick;
                try
                {
                    trace?.Invoke($"Artwork: {ownFiles.Count} logos found for club {club}; using " +
                        (fromSettings ? "the one in LogoPackFolder" : "the most recently changed file") + $": {pick}; others: " +
                        string.Join(" | ", ownFiles.Where(file => !string.Equals(file, pick, StringComparison.OrdinalIgnoreCase)).Take(5)));
                }
                catch (Exception) { }
            }
            return found;
        }

        /// <summary>v5.18: competition logos (graphics/pictures/comp/&lt;id&gt;/logo) from the logo packs, for the scoreboards.
        /// Trophy folders are skipped (their comp/&lt;id&gt;/logo maps are trophies); a folder named Competitions may also hold loose &lt;id&gt;.png.</summary>
        /// <param name="extra">Ids taken when they are met on the way; they never make the search longer.</param>
        public static Dictionary<uint, string> LocateCompLogos(IEnumerable<uint> ids, IEnumerable<string> userData, string explicitFolder,
            CancellationToken cancellation = default, IEnumerable<uint> extra = null, Dictionary<uint, string> balls = null)
        {
            var roots = new List<string>();
            string custom = explicitFolder?.Trim().Trim('"');
            if (!string.IsNullOrWhiteSpace(custom)) roots.Add(custom);
            foreach (var location in userData.Where(path => !string.IsNullOrWhiteSpace(path)).Distinct(StringComparer.OrdinalIgnoreCase))
            {
                roots.Add(Path.Combine(location, "graphics"));
                roots.Add(Path.Combine(location, "logos"));
            }
            var wanted = ids.ToHashSet();
            var found = new Dictionary<uint, string>();
            if (wanted.Count == 0) return found;
            // comp-logo-big-v1 (jacob 12-08 'EFL 흐리게'): a pack's 250 px logo was found first while another pack had 400–512 px art for the same
            // competition. Every competition folder is read and the biggest picture wins; outside folders named like competitions the
            // search still stops once each id has a logo (face/kit packs are not walked for nothing).
            var all = wanted.Concat(extra ?? Array.Empty<uint>()).ToHashSet();
            var area = new Dictionary<uint, long>();
            void Offer(uint id, string file)
            {
                long a = PictureArea(file);
                if (!found.TryGetValue(id, out _)) { found[id] = file; area[id] = a; wanted.Remove(id); }
                else if (a > area[id]) { found[id] = file; area[id] = a; }
            }
            foreach (var root in roots)
            {
                foreach (var folder in Folders(root, false, false, cancellation))
                {
                    if (folder.TrophyFolder) continue;
                    bool compFolder = IsCompFolder(folder.Path);
                    bool ballFolder = balls != null && Path.GetFileName(folder.Path).Equals("balls", StringComparison.OrdinalIgnoreCase);
                    if (wanted.Count == 0 && !compFolder && !ballFolder) continue;
                    foreach (var (id, file) in ReadMappings(folder.Path, image => CompLogoMappingId(image.Target, image.Source, folder.Path, all, balls), all, cancellation))
                        Offer(id, file);
                    if (compFolder)
                        foreach (uint id in all.Where(id => !found.ContainsKey(id)).ToArray())
                            if (ImagePath(folder.Path, id.ToString(CultureInfo.InvariantCulture)) is string loose) Offer(id, loose);
                }
            }
            return found;
        }

        // comp-find-v1: packs call the folder Competitions, comps, Comp Logos, Leagues, 대회 or 리그. A league word counts only as the
        // folder's own name, because club packs sort their clubs in folders under it.
        private static readonly string[] CompWords = { "comp", "comps", "대회", "대회로고", "대회 로고" };
        private static readonly string[] LeagueWords = { "league", "leagues", "league logos", "리그", "리그로고", "리그 로고" };
        private static bool IsCompFolder(string path)
        {
            if (path.IndexOf("competition", StringComparison.OrdinalIgnoreCase) >= 0) return true;
            var parts = path.Replace('\\', '/').ToLowerInvariant().Split('/', StringSplitOptions.RemoveEmptyEntries);
            return parts.Any(part => CompWords.Contains(part) || part.StartsWith("comp logo", StringComparison.Ordinal)) ||
                parts.Length > 0 && LeagueWords.Contains(parts[^1]);
        }

        /// <summary>comp-logo-big-v1: width × height from a PNG/JPEG header (no decode); file length as a fallback.</summary>
        private static long PictureArea(string file)
        {
            try
            {
                using var fs = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
                var h = new byte[32]; int n = fs.Read(h, 0, h.Length);
                if (n >= 24 && h[0] == 0x89 && h[1] == 0x50 && h[2] == 0x4E && h[3] == 0x47)
                    return (long)((h[16] << 24) | (h[17] << 16) | (h[18] << 8) | h[19]) * ((h[20] << 24) | (h[21] << 16) | (h[22] << 8) | h[23]);
                if (n >= 4 && h[0] == 0xFF && h[1] == 0xD8)
                {
                    fs.Position = 2; var b = new byte[9];
                    while (fs.Position < Math.Min(fs.Length, 1 << 20))
                    {
                        if (fs.ReadByte() != 0xFF) continue;
                        int marker = fs.ReadByte(); if (marker < 0) break;
                        if (marker == 0xD8 || marker == 0x01 || (marker >= 0xD0 && marker <= 0xD7)) continue;
                        if (fs.Read(b, 0, 2) < 2) break; int len = (b[0] << 8) | b[1];
                        if (marker >= 0xC0 && marker <= 0xC3) { if (fs.Read(b, 0, 5) < 5) break; return (long)((b[1] << 8) | b[2]) * ((b[3] << 8) | b[4]); }
                        fs.Position += len - 2;
                    }
                }
                return fs.Length / 64;
            }
            catch (Exception) { return 0; }
        }

        private static uint? CompLogoMappingId(string to, string from, string folder, HashSet<uint> wanted, Dictionary<uint, string> balls)
        {
            var parts = MappingParts(to);
            // Collect explicit ball mappings on the existing competition-pack walk. A ball is never a logo.
            if (balls != null && parts is { Length: 5 } && parts[0] == "graphics" && parts[1] == "pictures" &&
                parts[2] is "comp" or "competition" && parts[4] is "ball" or "matchball" &&
                DatabaseId(parts[3]) is uint id && wanted.Contains(id) && !balls.ContainsKey(id) &&
                ImagePath(folder, from) is string path) balls[id] = path;
            if (parts == null || parts.Length is < 5 or > 6 || parts[0] != "graphics" || parts[1] != "pictures" ||
                parts[2] is not ("comp" or "competition") || parts[4] is not ("logo" or "icon") ||
                // comp-find-v1: a pack may map only one size; the biggest picture of a folder wins anyway.
                parts.Length == 6 && parts[5] is not ("normal" or "small" or "large" or "huge" or "icon"))
                return null;
            return DatabaseId(parts[3]);
        }

        private static DateTime ChangedAt(string file)
        {
            try { return File.GetLastWriteTimeUtc(file); }
            catch (Exception) { return DateTime.MinValue; }
        }

        public static Dictionary<uint, string> LocateFaces(IEnumerable<uint> ids, IEnumerable<string> userData,
            CancellationToken cancellation = default, ISet<string> skip = null, string facePack = null)
        {
            var wanted = ids.ToHashSet();
            var faces = new Dictionary<uint, string>();
            if (wanted.Count == 0) return faces;
            // face-dir-v1: face pack folders the person picked (「설치·관리」 or FacePackFolder, ';' between several) come
            // first, so a pack on another drive works too. Every folder in them counts as a face folder.
            foreach (var root in FacePackRoots(facePack))
                foreach (var folder in Folders(root, false, false, cancellation))
                {
                    foreach (var (id, file) in ReadMappings(folder.Path, image => PortraitMappingId(image.Target), wanted, cancellation, 400_000_000))
                        if ((skip == null || !skip.Contains(file)) && faces.TryAdd(id, file)) wanted.Remove(id);
                    if (wanted.Count > 0)
                        foreach (var (id, file) in FacesByFileName(folder.Path, wanted, cancellation))
                            if ((skip == null || !skip.Contains(file)) && faces.TryAdd(id, file)) wanted.Remove(id);
                    if (wanted.Count == 0) return faces;
                }
            foreach (var location in userData.Where(path => !string.IsNullOrWhiteSpace(path)).Distinct(StringComparer.OrdinalIgnoreCase))
                foreach (var root in new[] { Path.Combine(location, "graphics"), Path.Combine(location, "faces"), Path.Combine(location, "skins") })
                    // face-walk-v1 (GitHub #231): logo / kit / background / stadium / trophy packs are not walked into, so a
                    // big kit or logo tree can no longer use up the folder budget before the face pack's own folders are reached.
                    foreach (var folder in Folders(root, false, Path.GetFileName(root).Equals("skins", StringComparison.OrdinalIgnoreCase), cancellation, NotFaceArt))
                    {
                        foreach (var (id, file) in ReadMappings(folder.Path, image => PortraitMappingId(image.Target), wanted, cancellation, 400_000_000))
                            if ((skip == null || !skip.Contains(file)) && faces.TryAdd(id, file)) wanted.Remove(id);
                        // Packs without a config.xml (or with one that misses a player) still name each face by
                        // the person's ID: 12345.png, r-12345.png. Only in face folders, so a club logo with the
                        // same number is never taken for a face.
                        if (wanted.Count > 0 && LooksLikeFaceFolder(Path.GetRelativePath(location, folder.Path)))
                            foreach (var (id, file) in FacesByFileName(folder.Path, wanted, cancellation))
                                if ((skip == null || !skip.Contains(file)) && faces.TryAdd(id, file)) wanted.Remove(id);
                        if (wanted.Count == 0) return faces;
                    }
            return faces;
        }

        /// <summary>face-dir-v1: the picked face pack folders that exist (';' or '|' between several).</summary>
        public static List<string> FacePackRoots(string facePack)
        {
            var roots = new List<string>();
            if (string.IsNullOrWhiteSpace(facePack)) return roots;
            foreach (var part in facePack.Split(new[] { ';', '|' }, StringSplitOptions.RemoveEmptyEntries))
            {
                var path = part.Trim().Trim('"');
                try { if (path.Length > 0 && Directory.Exists(path) && !roots.Contains(path, StringComparer.OrdinalIgnoreCase)) roots.Add(path); }
                catch (Exception e) when (e is IOException or UnauthorizedAccessException or ArgumentException) { }
            }
            return roots;
        }

        /// <summary>logo-loose-v1 (GitHub #391): the picked logo folder can be a whole 'graphics' folder with a face pack
        /// in it, where 1234.png is a person. Such folders give no loose club logos, so a face never becomes a crest.</summary>
        private static bool FaceFolderInside(string picked, string folder)
        {
            try
            {
                string name = Path.GetFileName(picked.TrimEnd('\\', '/'));
                bool face = IsFaceName(name) && !IsOtherArtName(name), art = !face && IsOtherArtName(name);
                string inside = Path.GetRelativePath(picked, folder);
                if (inside != ".")
                    foreach (var part in inside.Replace('\\', '/').Split('/'))
                    {
                        if (IsOtherArtName(part) && !IsFaceName(part)) { face = false; art = true; }
                        else if (art ? IsPlainFaceName(part) : IsFaceName(part)) { face = true; art = false; }
                    }
                return face;
            }
            catch (Exception e) when (e is IOException or ArgumentException) { return false; }
        }

        private static bool LooksLikeFaceFolder(string path)
        {
            // face-walk-v1: the deepest folder name that says what it holds decides: 'logos/clubs' is not a face folder
            // (club IDs could match person IDs), 'Logo Megapack/faces' is.
            // Under a logo / kit folder only a plain face name counts ('faces', 'cutout'), not 'players' (kit packs have those).
            bool face = false, art = false;
            foreach (var part in path.Replace('\\', '/').Split('/'))
            {
                if (IsOtherArtName(part) && !IsFaceName(part)) { face = false; art = true; }
                else if (art ? IsPlainFaceName(part) : IsFaceName(part)) { face = true; art = false; }
            }
            return face;
        }

        // face-walk-v1 (GitHub #231): Korean community packs name their face folders 건조 / gunzo / 컷아웃 / cutout / DF11 / 펨코.
        private static readonly string[] FaceWords = { "face", "페이스", "newgan", "portrait", "person", "player", "얼굴", "선수",
            "gunzo", "건조", "cutout", "컷아웃", "df11", "regen", "리젠", "펨코", "fmkorea" };
        private static readonly string[] OtherArtWords = { "logo", "로고", "badge", "엠블럼", "background", "배경", "stadium", "경기장",
            "troph", "트로피", "유니폼", "kitpack", "kit pack" };

        private static bool IsFaceName(string name)
        {
            var n = (name ?? "").ToLowerInvariant();
            return FaceWords.Any(n.Contains);
        }

        private static bool IsPlainFaceName(string name)
        {
            var n = (name ?? "").ToLowerInvariant();
            return IsFaceName(n) && !n.Contains("player") && !n.Contains("person") && !n.Contains("선수");
        }

        private static bool IsOtherArtName(string name)
        {
            var n = (name ?? "").ToLowerInvariant();
            return OtherArtWords.Any(n.Contains) || n == "kit" || n == "kits" || n.StartsWith("kits ") || n.StartsWith("kit ") || n.EndsWith(" kits");
        }

        /// <summary>face-walk-v1: a child folder not worth walking into while looking for faces. A logo / kit pack that keeps
        /// a face folder right inside it ('Logo Megapack/faces') is still walked.</summary>
        private static bool NotFaceArt(string path)
        {
            var name = Path.GetFileName(path);
            if (!IsOtherArtName(name) || IsFaceName(name)) return false;
            foreach (var child in Children(path))
                if (IsPlainFaceName(Path.GetFileName(child))) return false;
            return true;
        }

        private static List<(uint Id, string File)> FacesByFileName(string folder, HashSet<uint> wanted, CancellationToken cancellation)
        {
            var found = new List<(uint, string)>();
            try
            {
                foreach (var file in Directory.EnumerateFiles(folder, "*", new EnumerationOptions { IgnoreInaccessible = true }))
                {
                    cancellation.ThrowIfCancellationRequested();
                    if (!IsImageExtension(Path.GetExtension(file))) continue;
                    var stem = Path.GetFileNameWithoutExtension(file);
                    if (PersonPictureId(stem) is uint id && wanted.Contains(id)) found.Add((id, file));
                }
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException or ArgumentException) { }
            return found;
        }

        private static IEnumerable<(string Path, bool TrophyFolder)> Folders(string root, bool forceTrophies, bool skins,
            CancellationToken cancellation, Func<string, bool> skipChild = null)
        {
            if (!Directory.Exists(root)) yield break;
            var queue = new Queue<(string Path, int Depth, bool TrophyFolder)>();
            queue.Enqueue((root, 0, forceTrophies || IsTrophyName(Path.GetFileName(root))));
            int visited = 0;
            while (queue.Count > 0 && visited++ < 6000)
            {
                cancellation.ThrowIfCancellationRequested();
                var folder = queue.Dequeue();
                yield return (folder.Path, folder.TrophyFolder);
                if (folder.Depth >= (skins ? 5 : 10)) continue;
                var children = Children(folder.Path, root).OrderByDescending(c => IsArtworkPackName(Path.GetFileName(c)));
                // FM26 and later let the folder that sorts last win when two packs have the same picture,
                // so by default those are looked at first (ReverseOrder = false keeps the old A→Z order).
                children = ReverseOrder
                    ? children.ThenByDescending(c => Path.GetFileName(c), StringComparer.OrdinalIgnoreCase)
                    : children.ThenBy(c => Path.GetFileName(c), StringComparer.OrdinalIgnoreCase);
                foreach (var child in children)
                    if (skipChild == null || !skipChild(child))
                        queue.Enqueue((child, folder.Depth + 1, folder.TrophyFolder || IsTrophyName(Path.GetFileName(child))));
            }
        }

        // pack-link-v1: a pack kept on another drive and linked into the graphics folder (mklink /J) is read as FM reads it. A link to a place inside
        // the folder being walked is left out: it is walked anyway, and it could lead round in a circle.
        private static IEnumerable<string> Children(string folder, string root = null)
        {
            try
            {
                return new DirectoryInfo(folder).EnumerateDirectories("*", new EnumerationOptions { IgnoreInaccessible = true, AttributesToSkip = 0 })
                    .Where(d => (d.Attributes & FileAttributes.ReparsePoint) == 0 || Leads(d, root)).Select(d => d.FullName).ToArray();
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException or ArgumentException)
            {
                return Array.Empty<string>();
            }
        }

        private static bool Leads(DirectoryInfo link, string root)
        {
            try
            {
                if (link.ResolveLinkTarget(true) is not { } to) return true;   // no link (a OneDrive folder)
                if (!Directory.Exists(to.FullName)) return false;
                static string End(string path) => Path.TrimEndingDirectorySeparator(Path.GetFullPath(path)) + Path.DirectorySeparatorChar;
                string target = End(to.FullName), here = End(root ?? link.Parent?.FullName ?? link.FullName);
                return !target.StartsWith(here, StringComparison.OrdinalIgnoreCase) && !here.StartsWith(target, StringComparison.OrdinalIgnoreCase);
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException or ArgumentException) { return false; }
        }

        private static bool IsTrophyName(string name) =>
            (name?.Contains("troph", StringComparison.OrdinalIgnoreCase) ?? false) ||
            (name?.Contains("트로피", StringComparison.Ordinal) ?? false);

        private static bool IsArtworkPackName(string name) => IsTrophyName(name) ||
            (name?.Contains("logo", StringComparison.OrdinalIgnoreCase) ?? false) ||
            (name?.Contains("face", StringComparison.OrdinalIgnoreCase) ?? false) ||
            (name?.Contains("newgan", StringComparison.OrdinalIgnoreCase) ?? false);

        private static List<(uint Id, string File)> ReadMappings(string folder,
            Func<(string Source, string Target), uint?> parse, HashSet<uint> wanted, CancellationToken cancellation, long maxCharacters = 12_000_000)
        {
            var found = new List<(uint, string)>();
            var config = Path.Combine(folder, "config.xml");
            if (!File.Exists(config)) return found;
            try
            {
                using var reader = XmlReader.Create(config, new XmlReaderSettings
                {
                    DtdProcessing = DtdProcessing.Ignore,   // a config with a DOCTYPE line is read; what it declares is not
                    MaxCharactersInDocument = maxCharacters,
                });
                while (reader.Read())
                {
                    cancellation.ThrowIfCancellationRequested();
                    if (reader.NodeType != XmlNodeType.Element || reader.LocalName != "record") continue;
                    var from = reader.GetAttribute("from");
                    if (string.IsNullOrWhiteSpace(from)) continue;
                    uint? id = parse((from, reader.GetAttribute("to")));
                    if (id is not uint key || !wanted.Contains(key)) continue;
                    if (ImagePath(folder, from) is { } file) found.Add((key, file));
                }
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException or XmlException or ArgumentException) { }
            return found;
        }

        private static string[] MappingParts(string to) =>
            to?.Replace('\\', '/').Trim().ToLowerInvariant().Split('/', StringSplitOptions.RemoveEmptyEntries);

        private static uint? TrophyMappingId(string to, bool trophyFolder)
        {
            var parts = MappingParts(to);
            if (parts == null || parts.Length < 4 || parts[0] != "graphics" || parts[1] != "pictures")
                return null;
            bool mapsTrophy = parts[2] is "trophy" or "trophies" ||
                (parts[2] is "comp" or "competition" &&
                    (parts.Length == 5 && (parts[4] == "trophy" || parts[4] == "logo" && trophyFolder) ||
                        parts.Length == 4 && trophyFolder));
            return mapsTrophy ? DatabaseId(parts[3]) : null;
        }

        private static uint? ClubMappingId(string to)
        {
            var parts = MappingParts(to);
            if (parts == null || parts.Length is < 5 or > 6 || parts[0] != "graphics" || parts[1] != "pictures" ||
                parts[2] is not ("club" or "team") || parts[4] != "logo" || parts.Length == 6 && parts[5] != "normal")
                return null;
            return DatabaseId(parts[3]);
        }

        private static uint? PortraitMappingId(string to)
        {
            const string prefix = "graphics/pictures/person/";
            const string suffix = "/portrait";
            if (to == null) return null;
            var target = to.Trim().TrimStart('/').Replace('\\', '/');
            if (!target.StartsWith(prefix, StringComparison.OrdinalIgnoreCase) ||
                !target.EndsWith(suffix, StringComparison.OrdinalIgnoreCase) ||
                target.Length <= prefix.Length + suffix.Length) return null;
            return PersonPictureId(target.AsSpan(prefix.Length, target.Length - prefix.Length - suffix.Length));
        }

        /// <summary>
        /// face-mix-v1 (01-02, from another tool's bug list: a real player showed a newgen's face): "r-" marks a made-up player. A pack made for
        /// an older FM has r- numbers that real players carry in FM27, so r- only counts where FM27 has its newgens.
        /// </summary>
        private static uint? PersonPictureId(ReadOnlySpan<char> name)
        {
            bool made = name.StartsWith("r-", StringComparison.OrdinalIgnoreCase);
            if (made) name = name.Slice(2);
            return uint.TryParse(name, NumberStyles.None, CultureInfo.InvariantCulture, out uint id) && id > 0 && !(made && FmFaces.IsReal(id)) ? id : null;
        }

        public static uint? DatabaseId(string value) =>
            uint.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out var id) && id > 0 ? id : null;

        private static string ImagePath(string folder, string from)
        {
            var parts = from.Trim().Replace('\\', '/').Split('/');
            if (parts.Any(part => part.Length == 0 || part is "." or ".." || part.Contains(':'))) return null;
            string fullPath = Path.Combine(folder, Path.Combine(parts));
            if (IsImageExtension(Path.GetExtension(fullPath)) && File.Exists(fullPath)) return fullPath;
            foreach (var extension in new[] { ".png", ".jpg", ".jpeg" })
                if (File.Exists(fullPath + extension)) return fullPath + extension;
            return null;
        }

        private static bool IsImageExtension(string extension) =>
            extension.Equals(".png", StringComparison.OrdinalIgnoreCase) ||
            extension.Equals(".jpg", StringComparison.OrdinalIgnoreCase) ||
            extension.Equals(".jpeg", StringComparison.OrdinalIgnoreCase);
    }
}
