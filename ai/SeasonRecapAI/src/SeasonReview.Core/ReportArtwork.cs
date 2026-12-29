using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading;

namespace SeasonReview
{
    internal sealed class ArtworkSettings
    {
        public string Crest { get; set; }
        public string Kit { get; set; }
    }

    internal sealed record ArtworkCredit(string Title, string Author, string Source, string License, string LicenseUrl);
    internal sealed record ArtworkImage(string Mime, Lazy<byte[]> Contents)
    {
        public byte[] Bytes => Contents.Value;
        public ArtworkCredit Credit { get; init; }
        public bool FeatherTrophyEdges { get; init; }
    }
    internal sealed record ArtworkFolders(IReadOnlyList<string> GameFolders, string TrophyPack, string LogoPack, string FacePack = null);

    internal sealed partial class ReportArtwork
    {
        private const int MaxFileBytes = 8 * 1024 * 1024;
        private const int MaxCompetitionImages = 12;
        // drawn-trophy-v1 (jacob 12-12 '자체적으로 나오는 사진들은 바꾸자'): the three bundled museum photos are gone; a competition
        // without a pack picture gets one of the twelve original trophies by kind (TrophyOrDrawn).
        private readonly Dictionary<string, ArtworkImage> _competitions = new(StringComparer.OrdinalIgnoreCase), _compLogos = new(StringComparer.OrdinalIgnoreCase);
        private readonly Dictionary<uint, ArtworkImage> _faces = new(), _crests = new();

        public ArtworkImage Crest { get; private set; }

        private (byte R, byte G, byte B)? _clubColor;
        private bool _clubColorDone;

        /// <summary>
        /// The club's main colour, taken from the most common strong colour of the crest, for the
        /// drawn shirts on the pitch; a slate grey when the crest is missing, colourless or unreadable.
        /// </summary>
        public (byte R, byte G, byte B) ClubColor
        {
            get
            {
                if (!_clubColorDone)
                {
                    _clubColorDone = true;
                    try { if (Crest != null) _clubColor = DominantColor(ArtworkPixels.Decode(Crest, 64)); }
                    catch (Exception) { _clubColor = null; }
                }
                return _clubColor ?? ((byte)94, (byte)99, (byte)105);   // neutral-club-v1: was a deep red, so black and white clubs and saves without a logo pack looked like a red team
            }
        }

        internal static (byte, byte, byte)? DominantColor(ArtworkPixels pixels)
        {
            if (pixels?.Rgba == null) return null;
            // Buckets of hue (24 × 15°) for strong, mid-bright pixels, weighted by how vivid they are.
            // Gold and tan trim (15°–75°, not a vivid yellow) counts for less: many crests have a gold
            // rim around the club's real colour. A bucket's neighbours count half, so a colour split
            // over two buckets (red at 345° and 0°) is not beaten by one narrow band of trim.
            var weight = new double[24];
            var count = new int[24];
            var sums = new double[24, 3];
            var rgba = pixels.Rgba;
            for (int i = 0; i + 3 < rgba.Length; i += 4)
            {
                if (rgba[i + 3] < 200) continue;
                int r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
                int max = Math.Max(r, Math.Max(g, b)), min = Math.Min(r, Math.Min(g, b));
                if (max < 50 || max - min < 60) continue;
                double hue;
                if (max == r) hue = ((g - b) / (double)(max - min) + 6) % 6;
                else if (max == g) hue = (b - r) / (double)(max - min) + 2;
                else hue = (r - g) / (double)(max - min) + 4;
                int bucket = Math.Max(0, Math.Min(23, (int)(hue * 4)));
                double chroma = (max - min) / 255.0, saturation = (max - min) / (double)max;
                double w = chroma * chroma;
                if (hue >= 0.25 && hue < 1.25 && saturation < 0.75) w *= 0.55;
                weight[bucket] += w;
                count[bucket]++;
                sums[bucket, 0] += r * w; sums[bucket, 1] += g * w; sums[bucket, 2] += b * w;
            }
            double Share(int j, int centre) => j == centre ? 1.0 : 0.5;
            int best = -1;
            double bestScore = 0;
            for (int k = 0; k < 24; k++)
            {
                double score = 0;
                for (int d = -1; d <= 1; d++) { int j = (k + d + 24) % 24; score += weight[j] * Share(j, k); }
                if (score > bestScore) { bestScore = score; best = k; }
            }
            if (best < 0 || bestScore <= 0) return null;
            int pixelsNear = 0;
            double total = 0, red = 0, green = 0, blue = 0;
            for (int d = -1; d <= 1; d++)
            {
                int j = (best + d + 24) % 24;
                double share = Share(j, best);
                pixelsNear += count[j];
                total += weight[j] * share;
                red += sums[j, 0] * share; green += sums[j, 1] * share; blue += sums[j, 2] * share;
            }
            if (pixelsNear < 12 || total <= 0) return null;
            static byte Clamp(double v) => (byte)Math.Max(0, Math.Min(255, Math.Round(v)));
            return (Clamp(red / total), Clamp(green / total), Clamp(blue / total));
        }
        public ArtworkImage Kit { get; private set; }
        public ArtworkImage MvpPortrait { get; private set; }
        /// <summary>v5.18: the competition's logo from the logo packs (scoreboards); null when no pack has it.</summary>
        public ArtworkImage CompLogo(string name)
        {
            if (name == null) return null;
            if (_compLogos.TryGetValue(name, out var image)) return image;
            return CompId(name) is uint id && _logoFiles.TryGetValue(id, out var file) ? ReadImage(file, _ => { }) : null;
        }

        private readonly Dictionary<uint, string> _ballFiles = new();
        internal ArtworkImage CompBall(string name) =>
            name != null && CompId(name) is uint id && _ballFiles.TryGetValue(id, out var file) ? ReadImage(file, _ => { }) : null;

        public ArtworkImage Trophy(string name)
        {
            if (name == null) return null;
            if (_competitions.TryGetValue(name, out var image)) return image;
            return CompId(name) is uint id && _trophyFiles.TryGetValue(id, out var file) && ReadImage(file, _ => { }) is { } found
                ? TrophyImage(found) : null;
        }

        // comp-find-v1 (jacob 12-26 '로고나 이런것도 알아서 잘 가져오고'): the match may write a competition in another way than the season
        // data (spaces, 'Premier League' next to '잉글랜드 프리미어리그'), or it was entered after the last read. Then its id finds the picture.
        private readonly Dictionary<string, uint> _compIds = new(StringComparer.OrdinalIgnoreCase);
        private Dictionary<uint, string> _logoFiles = new(), _trophyFiles = new();
        private uint? CompId(string name) =>
            _compIds.TryGetValue(TrophyPack.Normalize(name), out var id) ? id : TrophyPack.KnownId(name, _division);

        // drawn-trophy-v1 (jacob 12-12 '모든대회 트로피나오게', FM코리아: a Europa League win had an empty trophy): every competition
        // without a picture in a pack gets one of our own drawn trophies (original art, no real trophy or logo), by its kind.
        private static readonly string[] DrawnKinds = { "ucl", "uel", "uecl", "cont", "world", "league1", "league2", "league3", "cup", "lcup", "cup3", "super" };
        private static readonly Dictionary<string, Lazy<ArtworkImage>> Drawn =
            DrawnKinds.ToDictionary(kind => kind, kind => new Lazy<ArtworkImage>(() => Embedded("trophy-drawn-" + kind + ".png", null)));
        private string _division;

        /// <summary>The competition's trophy picture, or our drawn trophy of its kind when no pack has one (trophy shelves, rooms, cabinets).</summary>
        public ArtworkImage TrophyOrDrawn(string name) => Trophy(name) ?? DrawnTrophy(name, _division);

        public static ArtworkImage DrawnTrophy(string name, string division)
        {
            if (string.IsNullOrWhiteSpace(name)) return null;
            try { return Drawn[TrophyKind(name, division)].Value; } catch (Exception) { return null; }
        }

        /// <summary>Which drawn trophy: ucl · uel · uecl · cont · world · league1-3 · cup · lcup · cup3 · super, from the name (English/Korean game text).</summary>
        public static string TrophyKind(string name, string division)
        {
            var t = " " + (name ?? "").ToLowerInvariant() + " ";
            bool Has(params string[] words) => words.Any(w => t.Contains(w));
            if (Has("club world", "클럽 월드컵", "intercontinental", "인터컨티넨탈")) return "world";
            bool superLeague = Has("super league", "superliga", "super lig", "슈퍼리그", "슈퍼 리그", "슈퍼리가", "쉬페르 리그");
            if (!superLeague && Has("super", "슈퍼", "shield", "실드", "쉴드", "trophée des champions", "트로페 데 샹피옹", "community", "supercopa", "supercoppa", "수페르코파", "수페르코파")) return "super";
            bool uefa = !Has("afc", "caf", "concacaf", "ofc", "아시아", "아프리카", "북중미", "오세아니아", "libertadores", "리베르타도레스", "sudamericana", "수다메리카나");
            if (uefa && Has("champions league", "챔피언스리그", "챔피언스 리그")) return "ucl";
            if (Has("conference league", "컨퍼런스")) return "uecl";
            if (Has("europa", "유로파")) return "uel";
            if (Has("champions ", "챔피언스", "libertadores", "리베르타도레스", "sudamericana", "수다메리카나", "concacaf", "afc ", "caf ", " acl",
                    "continental", "대륙", "asian", "african", "아시아", "아프리카", "북중미", "oceania", "오세아니아")) return "cont";
            if (Has("efl trophy", "efl 트로피", "fa trophy", "fa 트로피", "vertu", "papa john", "fa vase", "county cup", "트로피 ")) return "cup3";
            if (Has("league cup", "리그컵", "리그 컵", "efl cup", "efl컵", "carabao", "카라바오", "coupe de la ligue", "쿠프 드 라 리그", "copa de la liga", "taça da liga")) return "lcup";
            bool cupWord = Has("cup", "컵", "copa", "coppa", "코파", "코퍼", "pokal", "포칼", "coupe", "쿠프", "taça", "타사", "beker", "trophy", "트로피", "kupa", "puchar");
            bool sameAsDivision = !string.IsNullOrWhiteSpace(division) && string.Equals(name?.Trim(), division.Trim(), StringComparison.OrdinalIgnoreCase);
            if (!cupWord && (sameAsDivision || Has("league", "liga", "ligue", " lig", "리그", "division", "serie", "세리에", "eredivisie", "에레디비시",
                    "bundesliga", "분데스리가", "championship", "챔피언십", "premiership", "디비전", "primeira", "프리메이라", "superliga", "ekstraklasa", "allsvenskan", "eliteserien")))
            {
                if (Has("k리그1", "k 리그1", "k리그 1", "k league 1", "k-league 1", "k league1")) return "league1";
                if (Has("k리그2", "k 리그2", "k리그 2", "k league 2", "k-league 2", "k league2")) return "league2";
                if (Has("league one", "league two", "리그 원", "리그원", "리그 투", "리그투", "national league", "내셔널리그", "내셔널 리그", "3. liga", "3.리가", "3. 리가",
                        "serie c", "세리에 c", "national", "regionalliga", "primera federación", "segunda federación", "3부", "4부", "5부", "championnat national",
                        "league 1", "league 2", "리그1", "리그2", "k3", "k4")
                    ) return "league3";
                if (Has("championship", "챔피언십", "segunda", "세군다", "serie b", "세리에 b", "ligue 2", "리그 되", "리그되", "2. bundesliga", "2. 분데스리가",
                        "eerste divisie", "에이르스터", "2부", "k리그2", "k 리그2", "k리그 2", "liga 2", "1. lig", "laliga2", "laliga 2", "hypermotion", "ligapro")) return "league2";
                return "league1";
            }
            return cupWord ? "cup" : "cup3";
        }
        /// <summary>The player's face, or the club kit when the face is missing or could not be found.</summary>
        public ArtworkImage Face(uint? id) => id is uint key && _faces.TryGetValue(key, out var image) && image != null ? image : Kit;
        /// <summary>The player's face, or null when there is none (no kit in its place).</summary>
        public ArtworkImage OwnFace(uint? id) => id is uint key && _faces.TryGetValue(key, out var image) ? image : null;
        public ArtworkImage ClubLogo(uint? id) => id is uint key && _crests.TryGetValue(key, out var image) ? image : id is uint club ? FmLogos.Image(club) : null;   // fm-photo-v1: no pack has it, FM may

        public static ReportArtwork Load(SeasonData data, string reportFolder, Action<string> warn,
            ArtworkFolders locations = null, Action<string> trace = null, CancellationToken cancellation = default)
        {
            cancellation.ThrowIfCancellationRequested();
            if (locations != null) LabFaces.Folders = locations;   // lab-face-v1
            var artwork = new ReportArtwork();
            artwork._division = data.Division;
            var folder = Path.Combine(reportFolder, "artwork");
            var settings = data.Details?.Artwork;
            var gameFolders = locations?.GameFolders ?? Array.Empty<string>();
            uint? knownClub = TrophyPack.KnownClubId(data.ClubLongName) ?? TrophyPack.KnownClubId(data.Club);
            artwork.Crest = ReadFile(folder, settings?.Crest, warn);
            uint? clubId = data.ClubArtworkId ?? knownClub;
            var deals = data.Arrivals.Concat(data.Departures).ToArray();
            var clubIds = deals.Select(d => d.OtherClubId)
                .Concat(data.TeamIds.Values.Select(id => (uint?)id))
                .Concat(new[] { clubId, knownClub }).OfType<uint>()
                .Concat(SeasonHistory.JournalClubIds(data, reportFolder, warn)).Distinct().ToArray();
            foreach (var entry in TrophyPack.LocateCrests(clubIds, gameFolders, locations?.LogoPack, cancellation, clubId, trace))
                if (ReadImage(entry.Value, warn) is { } image) artwork._crests.Add(entry.Key, image);
            FmLogos.Want(clubIds.Where(id => !artwork._crests.ContainsKey(id)));
            if (artwork.Crest == null)
            {
                foreach (var id in new[] { clubId, knownClub }.OfType<uint>().Distinct())
                {
                    if (artwork.ClubLogo(id) is { } image)
                    {
                        artwork.Crest = image;
                        clubId = id;
                        break;
                    }
                }
            }
            var lineup = SeasonDetails.Rows((data.MatchLineup ?? data.Details?.Lineup)?.Players)
                .Where(player => !string.IsNullOrWhiteSpace(player.Name)).Take(11).ToArray();
            var lineupIds = lineup.Length == 0
                ? ReportBuilder.SelectLineup(data).Players.Select(p => p.PersonId)
                : lineup.Select(player => player.PersonId ?? data.PlayerId(player.Name));
            var mvp = data.PlayerOfTheSeason;
            var mvpId = mvp == null ? null : mvp.PersonId ?? data.PlayerId(mvp.Name);
            // Every squad player who played gets a face: player cards, TOTS, leaderboards and the wrap
            // show far more than the eleven and the transfers.
            // The whole squad, also before anyone has played (a new save in pre-season showed the crest for most players).
            var squadIds = data.Players.Select(player => player.PersonId)
                // v5.0: the youth part shows every young player (faces from a regen face pack too, when installed).
                .Concat(data.Players.Where(player => player.Age > 0 && player.Age <= 23).Select(player => player.PersonId))
                .Concat(data.YouthPlayers.Select(player => player.PersonId))
                .Concat(data.Shortlist.Select(player => player.PersonId))
                // v5.19: the scouting pool's faces too (search list and scouting centre).
                .Concat(data.SearchList.Select(player => player.PersonId))
                .Concat(data.ScoutedList.Select(player => player.PersonId));
            var portraitIds = lineupIds.Append(mvpId)
                .Concat(deals.Select(deal => deal.PersonId ?? data.PlayerId(deal.Player)))
                .Concat(squadIds).OfType<uint>().Distinct().ToList();
            // A face that cannot be read (too big, damaged, not a PNG/JPEG) is skipped and the next
            // pack that has the same player is tried, the way the game falls back between packs.
            var unreadable = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var remaining = portraitIds;
            for (int pass = 0; pass < 3 && remaining.Count > 0; pass++)
            {
                bool failed = false;
                foreach (var entry in TrophyPack.LocateFaces(remaining, gameFolders, cancellation, unreadable, locations?.FacePack))
                {
                    if (ReadImage(entry.Value, warn) is { } image) artwork._faces[entry.Key] = image;
                    else { unreadable.Add(entry.Value); failed = true; }
                }
                if (!failed) break;
                remaining = remaining.Where(id => !artwork._faces.ContainsKey(id)).ToList();
            }
            // fm-face-v2: no pack has him → the face FM drew itself, once FM has shown it. The rest are what FaceGrab looks out for.
            FmFaces.Open(data.Career, data.CareerStart);
            var faceless = portraitIds.Where(id => !artwork._faces.ContainsKey(id)).ToList();
            int fromGame = 0;
            foreach (var id in faceless)
                if (FmFaces.File(id) is { } own && ReadImage(own, warn) is { } image) { artwork._faces[id] = image; fromGame++; }
            FmFaces.Want(faceless);
            artwork.MvpPortrait = artwork.Face(mvpId);
            artwork.Kit = ReadFile(folder, settings?.Kit, warn);
            var manual = SeasonDetails.Rows(data.Details?.Competitions);
            foreach (var competition in manual)
            {
                if (artwork._competitions.Count >= MaxCompetitionImages) break;
                if (string.IsNullOrWhiteSpace(competition.Name) || artwork._competitions.ContainsKey(competition.Name)) continue;
                if (ReadFile(folder, competition.Image, warn) is { } image)
                    artwork._competitions.Add(competition.Name, TrophyImage(image));
            }
            // This season's competitions, then every trophy of the career (the trophy room shows those too).
            var past = SeasonHistory.JournalTitles(data, reportFolder, warn);
            var wanted = data.CompetitionIds.Keys.Concat(data.Cups.Select(cup => cup.Competition))
                .Concat(data.ConfirmedTitles).Concat(manual.Select(competition => competition.Name)).Append(data.Division)
                .Concat(past.Select(p => p.Name))
                .Where(name => !string.IsNullOrWhiteSpace(name))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Take(40)
                .Select(name =>
                {
                    var ids = new List<uint?> { data.CompetitionIds.TryGetValue(name, out var id) ? id : (uint?)null, TrophyPack.KnownId(name, data.Division) };
                    foreach (var won in past.Where(t => string.Equals(t.Name, name, StringComparison.OrdinalIgnoreCase)))
                    {
                        ids.Add(won.Id);
                        ids.Add(TrophyPack.KnownId(name, won.Division));
                    }
                    return (Name: name, Ids: ids.OfType<uint>().Distinct().ToArray());
                }).ToArray();
            foreach (var item in wanted)
                if (item.Ids.Length > 0) artwork._compIds.TryAdd(TrophyPack.Normalize(item.Name), item.Ids[0]);
            var files = artwork._trophyFiles = TrophyPack.Locate(wanted.SelectMany(item => item.Ids), gameFolders, locations?.TrophyPack, cancellation);
            try
            {
                var logoFiles = TrophyPack.LocateCompLogos(wanted.SelectMany(item => item.Ids), gameFolders, locations?.LogoPack, cancellation, TrophyPack.SetIds, artwork._ballFiles);
                artwork._logoFiles = logoFiles;
                foreach (var entry in wanted)
                    foreach (var id in entry.Ids)
                        if (logoFiles.TryGetValue(id, out var file) && ReadImage(file, warn) is { } logo) { artwork._compLogos[entry.Name] = logo; break; }
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception) { /* scoreboards fall back to drawn badges */ }
            var missing = new List<string>();
            int localCount = 0;
            foreach (var entry in wanted)
            {
                cancellation.ThrowIfCancellationRequested();
                var image = entry.Ids.Where(files.ContainsKey).Select(id => ReadImage(files[id], warn))
                    .FirstOrDefault(photo => photo != null);
                if (image != null) localCount++;
                else if (artwork._competitions.ContainsKey(entry.Name)) continue;
                if (image == null) missing.Add($"{entry.Name} ({(entry.Ids.Length > 0 ? string.Join("/", entry.Ids) : "no ID")})");
                else artwork._competitions[entry.Name] = TrophyImage(image);
            }
            trace?.Invoke($"Artwork: crest {(artwork.Crest != null ? "loaded" : "unavailable")} (club ID {clubId?.ToString() ?? "unknown"}); " +
                $"portraits {artwork._faces.Count} of {portraitIds.Count} players" +
                (artwork._faces.Count < portraitIds.Count ? $" (no picture: {string.Join(", ", portraitIds.Where(id => !artwork._faces.ContainsKey(id)).Take(12))})" : "") +
                (fromGame > 0 ? $", {fromGame} of them FM's own faces" : "") +
                $", club logos {artwork._crests.Count}, trophies from local packs {localCount}, " +
                $"drawn trophies for the rest; unpaired: {string.Join(", ", missing)}");
            return artwork;
        }

        private static ArtworkImage TrophyImage(ArtworkImage image) =>
            image.Mime == "image/jpeg" ? image with { FeatherTrophyEdges = true } : image;

        private static ArtworkImage ReadFile(string folder, string name, Action<string> warn)
        {
            if (string.IsNullOrWhiteSpace(name)) return null;
            if (name.IndexOfAny(new[] { '/', '\\', ':' }) >= 0 || Path.GetFileName(name) != name)
            {
                warn("Artwork names must be local filenames.");
                return null;
            }

            return ReadImage(Path.Combine(folder, name), warn);
        }

        /// <summary>lab-face-v1: one pack file's bytes (PNG or JPEG, 8 MB at most), or null.</summary>
        internal static byte[] PackPicture(string file) => PackImage(file)?.Contents?.Value;
        internal static ArtworkImage PackImage(string file) => ReadImage(file, _ => { });

        private static ArtworkImage ReadImage(string file, Action<string> warn)
        {
            try
            {
                using var input = File.OpenRead(file);
                if (input.Length > MaxFileBytes) throw new InvalidDataException("maximum image size is 8 MB");
                Span<byte> header = stackalloc byte[24];
                int size = 0;
                while (size < header.Length)
                {
                    int read = input.Read(header.Slice(size));
                    if (read == 0) break;
                    size += read;
                }
                var mime = Detect(header.Slice(0, size));
                if (mime == null) throw new InvalidDataException("use a PNG or JPEG image");
                return new ArtworkImage(mime, new Lazy<byte[]>(() => ReadBytes(file, mime, warn)));
            }
            catch (Exception e) when (e is IOException or InvalidDataException or UnauthorizedAccessException or ArgumentException)
            {
                warn($"Artwork '{Path.GetFileName(file)}' could not be loaded: {e.Message}");
                return null;
            }
        }

        private static byte[] ReadBytes(string file, string mime, Action<string> warn)
        {
            try
            {
                using var input = File.OpenRead(file);
                if (input.Length > MaxFileBytes) throw new InvalidDataException("maximum image size is 8 MB");
                var bytes = new byte[(int)input.Length];
                int read = 0;
                while (read < bytes.Length)
                {
                    int count = input.Read(bytes, read, bytes.Length - read);
                    if (count == 0) throw new EndOfStreamException();
                    read += count;
                }
                return Detect(bytes) == mime ? bytes : null;
            }
            catch (Exception e) when (e is IOException or InvalidDataException or UnauthorizedAccessException or ArgumentException)
            {
                warn($"Artwork '{Path.GetFileName(file)}' could not be loaded: {e.Message}");
                return null;
            }
        }

        private static readonly Lazy<ArtworkImage>[] Medals =
        {
            new(() => Embedded("medal-bronze.png", null)), new(() => Embedded("medal-silver.png", null)),
            new(() => Embedded("medal-gold.png", null)), new(() => Embedded("medal-legend.png", null)),
        };

        /// <summary>The mod's own medal picture for an achievement tier (0 bronze … 3 legend), or null when missing.</summary>
        public static ArtworkImage Medal(int tier) => tier >= 0 && tier < Medals.Length ? Medals[tier].Value : null;

        private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, ArtworkImage> BadgeIcons = new(StringComparer.Ordinal);

        /// <summary>
        /// The achievement's picture (badge-&lt;id&gt;.png), else its category's picture (badge-cat-&lt;category&gt;.png),
        /// else null. Drawn from Noto Color Emoji (SIL Open Font License); the tier frame is added by the page.
        /// </summary>
        public static ArtworkImage BadgeIcon(string id, string category)
        {
            ArtworkImage Load(string name) => BadgeIcons.GetOrAdd(name, key =>
            {
                try { return Embedded(key, null); }
                catch (Exception) { return null; }
            });
            if (!string.IsNullOrEmpty(id) && id.All(c => char.IsLetterOrDigit(c)) && Load("badge-" + id + ".png") is { } own) return own;
            if (!string.IsNullOrEmpty(category) && category.All(c => char.IsLetterOrDigit(c)) && Load("badge-cat-" + category + ".png") is { } shared) return shared;
            return Load("badge-cat-league.png");
        }

        private static readonly Lazy<ArtworkImage> CoverScene = new(() => { try { return Embedded("scene-home.jpg", null); } catch (Exception) { return null; } });
        /// <summary>mg-art-v1: the dimmed stadium behind the cover (Magnific, Plus licence: background only; shrunk 1024px copy).</summary>
        public static ArtworkImage Scene => CoverScene.Value;

        private static readonly Dictionary<string, ArtworkImage> Bands = new(StringComparer.Ordinal);
        /// <summary>recap-art-v2 (jacob 12-11 '메그니픽 이용하면 더 업글'): a dimmed picture band behind a page's title
        /// (Magnific, background only; 640x160 JPG copies in assets/band-&lt;page&gt;.jpg). Null when the page has none.</summary>
        public static ArtworkImage Band(string page)
        {
            if (string.IsNullOrEmpty(page) || page == "summary") return null;
            lock (Bands)
            {
                if (!Bands.TryGetValue(page, out var band))
                {
                    try { band = Embedded("band-" + page + ".jpg", null); }
                    catch (Exception) { band = null; }
                    Bands[page] = band;
                }
                return band;
            }
        }

        private static readonly Dictionary<string, ArtworkImage> Seals = new(StringComparer.Ordinal);
        /// <summary>yic-v2: a seal by the cover title (assets/seal-&lt;key&gt;.png, 96px, Gemini asset pack vol2). Null for an unknown key.</summary>
        public static ArtworkImage Seal(string key)
        {
            if (string.IsNullOrEmpty(key) || !key.All(char.IsLetter)) return null;
            lock (Seals)
            {
                if (!Seals.TryGetValue(key, out var seal))
                {
                    try { seal = Embedded("seal-" + key + ".png", null); }
                    catch (Exception) { seal = null; }
                    Seals[key] = seal;
                }
                return seal;
            }
        }

        private static ArtworkImage Embedded(string name, ArtworkCredit credit)
        {
            using var input = typeof(ReportArtwork).Assembly.GetManifestResourceStream("SeasonReview.art." + name);
            if (input == null) return null;
            using var buffer = new MemoryStream();
            input.CopyTo(buffer);
            var bytes = buffer.ToArray();
            return Detect(bytes) is { } mime ? new ArtworkImage(mime, new Lazy<byte[]>(() => bytes)) { Credit = credit } : null;
        }

        private static string Detect(ReadOnlySpan<byte> bytes)
        {
            if (bytes.Length >= 24 && bytes[0] == 137 && bytes[1] == 80 && bytes[2] == 78
                && bytes[3] == 71 && bytes[4] == 13 && bytes[5] == 10 && bytes[6] == 26 && bytes[7] == 10)
                return "image/png";
            if (bytes.Length >= 4 && bytes[0] == 255 && bytes[1] == 216 && bytes[2] == 255)
                return "image/jpeg";
            return null;
        }
    }
}
