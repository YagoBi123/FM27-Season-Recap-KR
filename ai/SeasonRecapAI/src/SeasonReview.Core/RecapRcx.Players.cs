using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    internal sealed partial class RecapRcx
    {
        private PlayerPage _playerPage;
        internal PlayerPage Players => _playerPage ??= new PlayerPage(Doc, Strings);

        // References belong to this one finished ReportDocument. No requests for a
        // new squad, LeagueSnapshot, awards, faces or stats when a view is opened.
        internal sealed class PlayerPage
        {
            internal enum Metric { Apps, Goals, Assists, Rating, Contributions }

            internal sealed record LeagueRate(string Value, string Percentile, string AsOf);
            internal sealed record Leader(string Title, string Name, string Value, PlayerSeason Player);
            internal sealed record TopGroup(string Label, List<Leader> Entries);

            internal readonly IReadOnlyList<PlayerSeason> Rows;
            internal readonly PlayerSeason Mvp;
            internal readonly string AwardReason;
            internal readonly bool Final, HasPosition, HasRating, HasMidSeason;
            internal readonly int Matches, Minimum, MaxGoals, MaxAssists, MaxContributions, MaxApps;
            internal readonly List<Leader> Leaders = new();
            internal readonly List<TopGroup> Top = new();
            internal readonly List<SeasonAward> Official = new();
            internal readonly Dictionary<PlayerSeason, LeagueRate> Expected = new();
            private readonly Dictionary<(Metric Key, bool Descending, int Filter), PlayerSeason[]> _orders = new();

            internal static string Mark(PlayerSeason p) => p.Name + (p.JoinedMidSeason ? " *" : "");
            internal static bool Rated(PlayerSeason p) => p.AverageRating is > 0 and <= 10;
            internal static bool Front(PlayerSeason p) => p.PositionLine == 5 || p.Position is "AML" or "AMR" or "STC" or "STL" or "STR";
            private static bool Named(string value) => !string.IsNullOrWhiteSpace(value) && value != "-" && value != "?";

            internal PlayerPage(ReportDocument doc, Strings strings)
            {
                Rows = Array.Empty<PlayerSeason>();
                if (doc?.Data is not SeasonData data) return;
                // The same identity as ReportBuilder.Details, independent from Yagobi honours.
                Official.AddRange(SeasonDetails.Rows(data.Details?.Awards).Concat(data.Awards)
                    .Where(a => a != null && Named(a.Name)).GroupBy(a => (a.Name, a.Recipient, a.Date))
                    .Select(g => g.First()).OrderByDescending(a => a.Date));
                if (data.Unavailable.Contains("players")) return;
                var all = data.Players.Where(p => p != null && !p.LoanedOut && Named(p.Name)).ToArray();
                Rows = all.Where(p => p.Appearances > 0).ToArray();
                if (Rows.Count == 0) return;

                Matches = data.CompetitiveMatches;
                Minimum = data.PlayerOfTheSeasonMinimum;
                Final = data.ReadyForFinalReview;
                HasPosition = Rows.Any(p => Named(p.Position));
                HasRating = Rows.Any(Rated);
                HasMidSeason = Rows.Any(p => p.JoinedMidSeason);
                MaxApps = Rows.Max(p => p.Appearances);
                MaxGoals = Rows.Max(p => p.Goals);
                MaxAssists = Rows.Max(p => p.Assists);
                MaxContributions = Rows.Max(p => p.Goals + p.Assists);
                // Keep the builder's actual decision, including tiebreaks. A table
                // sort, minimum-appearance filter or short season cannot elect an MVP.
                if (data.PlayerOfTheSeason is { } winner && Rated(winner) &&
                    Rows.Contains(winner) && winner.Appearances >= Minimum)
                {
                    Mvp = winner;
                    var block = doc.Sections.SelectMany(s => s.Blocks).OfType<SeasonMvp>()
                        .FirstOrDefault(x => x.Name == Mark(winner));
                    AwardReason = Matches > 0 && Named(block?.Selection) ? block.Selection :
                        (Minimum > 0 ? $"최소 {Minimum}경기 출전 · " : "") + "평점 우선 · 동률은 골 관여, 출전 순";
                }

                // PlayerHonours is moved to the awards tab by JoinPages. Take its
                // exact honourees (including the >=3 threshold) rather than ranking
                // the roster again. A shared display name is never an identity.
                if (strings != null)
                {
                    var honours = doc.Sections.SelectMany(s => s.Blocks).OfType<PlayerHonours>()
                        .SelectMany(h => h.Titles).ToArray();
                    void AddHonour(string key, string label, Func<PlayerSeason, int> count, string unit)
                    {
                        var award = honours.FirstOrDefault(h => h.Kicker == strings.Get(key));
                        var player = Unique(award?.Title);
                        if (player != null && count(player) >= 3)
                            Leaders.Add(new Leader(label, Mark(player), count(player) + unit, player));
                    }
                    AddHonour("honour.scorer", "최다 득점", p => p.Goals, "골");
                    AddHonour("honour.creator", "최다 도움", p => p.Assists, "도움");
                    ReadPublishedLeaders(doc, strings);
                }
                var most = Rows.First(p => p.Appearances == MaxApps);
                Leaders.Add(new Leader("최다 출전", Mark(most), MaxApps + "경기", most));

                // The lab only emits sufficiently strong, validated comparisons.
                // Join the already emitted xG row to exactly one squad name.
                foreach (var section in doc.Sections)
                {
                    var blocks = section.Blocks;
                    for (int i = 0; i + 2 < blocks.Count; i++)
                    {
                        if (blocks[i] is not Subheading { Key: "lab.league.title" } ||
                            blocks[i + 1] is not Note note || !Named(note.Text) ||
                            blocks[i + 2] is not Table table) continue;
                        var date = note.Text.Split(new[] { " · " }, StringSplitOptions.None)[0];
                        foreach (var row in table.Rows)
                        {
                            if (row == null || row.Length != 4 || row[1] != "xG" || !Named(row[2]) ||
                                !Named(row[3]) || !Named(date)) continue;
                            var matches = all.Where(p => p.Name == row[0]).Take(2).ToArray();
                            if (matches.Length != 1 || matches[0].Minutes < 450 || !Rows.Contains(matches[0])) continue;
                            Expected.TryAdd(matches[0], new LeagueRate(row[2], row[3], date));
                        }
                    }
                }
            }

            private PlayerSeason Unique(string name)
            {
                if (!Named(name)) return null;
                var matches = Rows.Where(p => Mark(p) == name).Take(2).ToArray();
                return matches.Length == 1 ? matches[0] : null;
            }

            // Reuse the five published rows, including their ordering, eligibility
            // and localized numbers. A missing group is omitted, never guessed.
            private void ReadPublishedLeaders(ReportDocument doc, Strings strings)
            {
                var blocks = doc.Sections.FirstOrDefault(s => s.Id == "players")?.Blocks;
                if (blocks == null) return;
                void Read(string title, string label, int column)
                {
                    for (int i = 0; i + 1 < blocks.Count; i++)
                    {
                        if (blocks[i] is not Subheading heading || heading.Text != title ||
                            blocks[i + 1] is not Table table || table.Headers?.Length != 7) continue;
                        var entries = new List<Leader>();
                        foreach (var cells in table.Rows.Take(5))
                        {
                            if (cells?.Length != 7 || !Named(cells[0]) || !Named(cells[column])) continue;
                            entries.Add(new Leader(label, cells[0], cells[column], Unique(cells[0])));
                        }
                        if (entries.Count > 0) Top.Add(new TopGroup(label, entries));
                        break;
                    }
                }
                Read(strings.Format("players.scorers"), "득점", 4);
                Read(strings.Format("players.assists"), "도움", 5);
                Read(strings.Format("players.ratings", ("min", strings.Count(Minimum, "appearance"))), "평점", 6);
            }

            internal static double Value(PlayerSeason p, Metric key) => key switch
            {
                Metric.Apps => p.Appearances,
                Metric.Goals => p.Goals,
                Metric.Assists => p.Assists,
                Metric.Contributions => p.Goals + p.Assists,
                _ => p.AverageRating
            };

            internal IReadOnlyList<PlayerSeason> Ordered(Metric key, bool descending, int filter)
            {
                if (_orders.TryGetValue((key, descending, filter), out var saved)) return saved;
                var candidates = Rows.Where(p => filter == 0 || Front(p) == (filter == 1));
                var ordered = candidates.OrderBy(p => key == Metric.Rating && !Rated(p))
                    .ThenBy(p => descending ? -Value(p, key) : Value(p, key))
                    .ThenByDescending(p => p.Appearances).ThenBy(p => p.Name, StringComparer.Ordinal).ToArray();
                return _orders[(key, descending, filter)] = ordered;
            }

            internal static int? AppearanceShare(PlayerSeason player, int total) =>
                player == null || player.JoinedMidSeason || total <= 0 || player.Appearances <= 0 ||
                player.Appearances > total ? null : (int)Math.Round(player.Appearances * 100d / total);

            internal static string PerGame(PlayerSeason player) => player.Appearances > 0 ?
                ((player.Goals + player.Assists) / (double)player.Appearances).ToString("0.00", CultureInfo.InvariantCulture) : null;
        }
    }
}
