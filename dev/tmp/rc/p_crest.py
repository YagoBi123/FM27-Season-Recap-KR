for root in ['/home/claude/src_ai/SeasonRecapAI/src','/home/claude/src/SeasonRecap/src']:
    f=root+'/SeasonReview.Core/TrophyPack.cs'; raw=open(f,'rb').read(); bom=raw.startswith(b'\xef\xbb\xbf'); s=raw.decode('utf-8-sig')
    a="""        public static Dictionary<uint, string> LocateCrests(IEnumerable<uint> ids, IEnumerable<string> userData, string explicitFolder,
            CancellationToken cancellation = default)
        {"""
    b="""        /// <param name="own">The manager's club. Every pack is read for it, and when several packs have its
        /// logo the picture file changed most recently wins (a logo the person has just replaced), unless the
        /// folder set in the settings has one.</param>
        public static Dictionary<uint, string> LocateCrests(IEnumerable<uint> ids, IEnumerable<string> userData, string explicitFolder,
            CancellationToken cancellation = default, uint? own = null, Action<string> trace = null)
        {
            var ownFiles = new List<string>();"""
    assert s.count(a)==1; s=s.replace(a,b)
    a="""                    foreach (var (id, file) in ReadMappings(folder.Path, image => ClubMappingId(image.Target), wanted, cancellation))
                        if (found.TryAdd(id, file)) wanted.Remove(id);
                    if (string.Equals(root, custom, StringComparison.OrdinalIgnoreCase))
                        foreach (uint id in wanted.ToArray())
                            if (ImagePath(folder.Path, id.ToString(CultureInfo.InvariantCulture)) is string loose)
                            {
                                found[id] = loose;
                                wanted.Remove(id);
                            }
                    if (wanted.Count == 0) return found;
                }
            }
            return found;
        }"""
    b="""                    foreach (var (id, file) in ReadMappings(folder.Path, image => ClubMappingId(image.Target), wanted, cancellation))
                    {
                        if (own is uint mine && id == mine)
                        {
                            // Stays wanted, so that every pack is read for it.
                            found.TryAdd(id, file);
                            if (!ownFiles.Contains(file, StringComparer.OrdinalIgnoreCase)) ownFiles.Add(file);
                        }
                        else if (found.TryAdd(id, file)) wanted.Remove(id);
                    }
                    if (string.Equals(root, custom, StringComparison.OrdinalIgnoreCase))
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

        private static DateTime ChangedAt(string file)
        {
            try { return File.GetLastWriteTimeUtc(file); }
            catch (Exception) { return DateTime.MinValue; }
        }"""
    assert s.count(a)==1; s=s.replace(a,b)
    open(f,'w',encoding='utf-8-sig' if bom else 'utf-8',newline='').write(s)
    f=root+'/SeasonReview.Core/ReportArtwork.cs'; raw=open(f,'rb').read(); bom=raw.startswith(b'\xef\xbb\xbf'); s=raw.decode('utf-8-sig')
    a=".Concat(SeasonHistory.JournalClubIds(data, reportFolder, warn)).Distinct(), gameFolders, locations?.LogoPack, cancellation))"
    assert s.count(a)==1; s=s.replace(a,a[:-2]+", clubId, trace))")
    open(f,'w',encoding='utf-8-sig' if bom else 'utf-8',newline='').write(s)
    print('ok',root)
