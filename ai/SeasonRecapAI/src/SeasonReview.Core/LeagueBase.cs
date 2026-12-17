using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Threading.Tasks;

namespace SeasonReview
{
    /// <summary>dlg-v1. A separate, low-priority walk of the manager's division. All reader
    /// callbacks and frame accounting live on the game thread. Only detached values go to disk workers.</summary>
    internal static class LeagueBase
    {
        internal sealed class Player
        {
            internal string Name, Position, Club;
            internal long? Id, ClubId;
            internal DateTime? ContractEnd;
            internal int Minutes;
            internal bool Ours;
            // Compile paths once, on the first league row. No per-player path
            // concatenations or repeated dictionary growth on the game thread.
            internal static readonly (string Path, string Key)[] Numbers = SeasonSpec.LeagueStats
                .Select(field => (Path: field.Property + ".PropertyValue", field.Key))
                .Concat(SeasonSpec.LeagueFields.Select(field => (Path: field.Property, field.Key))).ToArray();
            internal readonly Dictionary<string, double> Stats = new(Numbers.Length);
        }

        internal sealed class Walk
        {
            internal Action<string> Log;
            private DateTime _nextAt = DateTime.UtcNow.AddSeconds(60), _started, _fallback;
            private string _game, _start, _day, _career, _div, _season, _club;
            private long? _clubId;
            private bool _active, _checked, _scan, _table, _complete;
            private int _played, _count, _skip, _take = ScoutWorld.TeamsPerChunk, _slow, _tail;
            private double _worst;
            private List<Player> _rows = new();
            private readonly Dictionary<long, int> _ids = new();
            private readonly HashSet<string> _tableTeams = new(StringComparer.Ordinal);
            private readonly HashSet<string> _teams = new(StringComparer.Ordinal);
            private readonly HashSet<string> _warned = new(StringComparer.Ordinal);
            private Task<(string Date, string Season, int Played)> _last;
            private Task<(string[] Dropped, int Bytes)> _saving;

            internal bool Due => !Sampling && DateTime.UtcNow >= _nextAt;
            internal bool Sampling => _active || _tail > 0;
            internal bool Working => Sampling || _last is { IsCompleted: false } || _saving is { IsCompleted: false };
            internal bool Overdue => _active && (_worst >= ScoutWorld.StopFrameMs ||
                DateTime.UtcNow - _started > TimeSpan.FromSeconds(ScoutWorld.ChunkTimeoutSeconds));

            private static string Day(string raw) =>
                SeasonDataBuilder.Date(raw)?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

            // Called on load, change of bindings or a confirmed save switch. An outstanding save
            // owns its old rows and career. We still observe its outcome before asking for another.
            internal void Unloaded()
            {
                ClearSample();
                _active = _checked = false;
                _game = _start = _day = _career = null;
                _nextAt = DateTime.UtcNow.AddSeconds(60);
                _fallback = default;
            }

            private void ClearSample()
            {
                _scan = _table = _complete = false;
                _tail = _slow = _skip = _count = 0;
                _take = ScoutWorld.TeamsPerChunk;
                _last = null;
                _rows.Clear();
                _ids.Clear();
                _tableTeams.Clear();
                _teams.Clear();
            }

            // Peeks are hints only. Rare fallback probes cover unbound names or a stale game day.
            // Never let a worker touch the host logger or wait for IO on a game frame.
            internal bool WantsProbe(string gameDate, string gameName, string gameStartDate)
            {
                if (!Due || ScoutWorld.Walking) return false;
                if (_saving != null)
                {
                    if (!_saving.IsCompleted) return false;
                    var saved = _saving;
                    _saving = null;
                    if (saved.IsFaulted) Log?.Invoke("LeagueBase save failed: " + saved.Exception.GetBaseException().Message);
                    else if (!saved.IsCanceled)
                    {
                        Log?.Invoke($"LeagueBase league-base.json: {saved.Result.Bytes} bytes.");
                        foreach (string key in saved.Result.Dropped)
                            if (_warned.Add(key)) Log?.Invoke("LeagueBase unavailable at other clubs: " + key);
                    }
                }
                if (_last != null)
                {
                    if (!_last.IsCompleted) return false;
                    var history = _last;
                    _last = null;
                    if (history.IsFaulted) Log?.Invoke("LeagueBase checkpoint failed: " + history.Exception.GetBaseException().Message);
                    else if (!history.IsCanceled)
                    {
                        var last = history.Result;
                        // Fail closed on rewind. An older archive visit must not replace a newer baseline.
                        _scan = string.CompareOrdinal(last.Date, _day) < 0 &&
                            (last.Season != _season || _played > last.Played);
                    }
                }

                if (_scan || !_checked) return true;
                string day = Day(gameDate), name = SeasonDataBuilder.Text(gameName), start = SeasonDataBuilder.Text(gameStartDate);
                bool changed = (day != null && day != _day) || (name != null && name != _game) || (start != null && start != _start);
                bool missing = day == null || name == null || start == null;
                if (!changed && (!missing || DateTime.UtcNow < _fallback))
                {
                    _nextAt = DateTime.UtcNow.AddSeconds(3);
                    return false;
                }
                return true;
            }

            // Only a successful, explicitly idle match probe can supply these bound values.
            internal Spec Next(string gameDate, string gameName, string gameStartDate)
            {
                if (!Due || ScoutWorld.Walking || _last != null || _saving != null) return null;
                string day = Day(gameDate), game = SeasonDataBuilder.Text(gameName), start = SeasonDataBuilder.Text(gameStartDate);
                if (day == null || game == null || start == null)
                {
                    _nextAt = DateTime.UtcNow.AddSeconds(15);
                    return null;
                }
                if (_game != null && (_game != game || _start != start || string.CompareOrdinal(day, _day) < 0))
                {
                    Unloaded();
                    return null;
                }
                _game = game;
                _start = start;
                _fallback = DateTime.UtcNow.AddSeconds(60);
                if (_day != day)
                {
                    ClearSample();
                    _checked = false;
                    _day = day;
                    _career = LeagueSnapshot.Career(game, start);
                }
                if (_scan) return SeasonSpec.BuildWorldChunk("mine", 0, 0, 0, _skip, _take, _table, attrs: false, league: true);
                if (!_checked && !string.IsNullOrEmpty(_career)) return SeasonSpec.BuildLeagueCheck();
                _nextAt = DateTime.UtcNow.AddSeconds(3);
                return null;
            }

            internal void Started()
            {
                _started = DateTime.UtcNow;
                _worst = 0;
                _active = true;
            }

            internal void Paused()
            {
                // Never shorten a load delay if the game changed while a chunk was being cancelled.
                _active = false;
                var retry = DateTime.UtcNow.AddSeconds(5);
                if (retry > _nextAt) _nextAt = retry;
            }

            internal void Failed()
            {
                _active = false;
                Log?.Invoke($"LeagueBase chunk {(DateTime.UtcNow - _started).TotalMilliseconds:0} ms failed, worst frame {_worst:0} ms.");
                Guard(true, _worst);
            }

            // Sample the cleanup frames as well. Do not publish the final chunk until its tail
            // passes the guard, even if the game was fast during all the reader ticks.
            internal void Frame(double ms)
            {
                if (_active) _worst = Math.Max(_worst, ms);
                else if (_tail > 0)
                {
                    _tail--;
                    if (ms > ScoutWorld.SlowFrameMs)
                    {
                        Log?.Invoke($"LeagueBase cleanup frame {ms:0} ms.");
                        if (!Guard(true, ms)) return;
                    }
                    if (_tail == 0 && _complete) Publish();
                }
            }

            private bool Guard(bool slow, double ms)
            {
                if (slow)
                {
                    _slow++;
                    _take = Math.Max(1, _take / 2);
                }
                else
                {
                    _slow = 0;
                    if (ms < ScoutWorld.SlowFrameMs / 2 && _take < ScoutWorld.TeamsPerChunk) _take++;
                }
                _nextAt = DateTime.UtcNow.AddMilliseconds(ScoutWorld.GapMs * (slow ? 3 : 1));
                if (ms < ScoutWorld.StopFrameMs && _slow < ScoutWorld.SlowStop) return true;
                Stop("freeze guard");
                return false;
            }

            private void Stop(string reason)
            {
                Log?.Invoke("LeagueBase stopped for " + _day + ": " + reason);
                ClearSample();
                _checked = true;
            }

            internal void Done(GameRecord raw)
            {
                if (!_active) return;
                if (ScoutWorld.Walking || raw == null || SeasonDataBuilder.Bool(raw.Get("IsDuringMatch")) ||
                    SeasonDataBuilder.Bool(raw.Get("IsViewingMatch"))) { Paused(); return; }
                _active = false;
                var elapsed = (DateTime.UtcNow - _started).TotalMilliseconds;
                Log?.Invoke($"LeagueBase chunk {elapsed:0} ms, worst frame {_worst:0} ms, " +
                    (_scan ? $"teams {_skip} + {_take}" : "league check"));
                if (!Guard(_worst > ScoutWorld.SlowFrameMs || elapsed > ScoutWorld.ChunkTimeoutSeconds * 1000, _worst)) return;
                if (elapsed > ScoutWorld.ChunkTimeoutSeconds * 1000) return;
                _tail = 10;

                if (_day != Day(raw.Get("CurrentGameDate")) || _game != SeasonDataBuilder.Text(raw.Get("GameName")) ||
                    _start != SeasonDataBuilder.Text(raw.Get("GameStartDate")))
                {
                    Stop("identity or date changed");
                    return;
                }
                string club = SeasonDataBuilder.Text(raw.Get(SeasonSpec.Team + ".Name"));
                string div = SeasonDataBuilder.Text(raw.Get(SeasonSpec.Division + ".Name"));
                string season = SeasonDataBuilder.Text(raw.Get(SeasonSpec.Division + ".SeasonName"));
                if (!_scan)
                {
                    _checked = true;
                    if (club == null || div == null || season == null) return;
                    _club = club;
                    _clubId = TrophyPack.DatabaseId(raw.Get(SeasonSpec.Club + ".UniqueId"));
                    _season = season;
                    _div = div;
                    CheckTable(raw);
                }
                else if (_club != club || _div != div || _season != season) Stop("club or competition changed");
                else
                {
                    try { ReadChunk(raw); }
                    catch (Exception ex) { Stop("unusable chunk: " + ex.Message); }
                }
            }

            private void CheckTable(GameRecord raw)
            {
                // Count fixtures across the whole table, so another club playing also counts.
                // Reject incomplete tables and half-updated (odd) totals, and never use cup results.
                var rows = raw.Items(SeasonSpec.Stages).Select(s => s.Items(SeasonSpec.LeagueTable))
                    .Where(t => t.Count >= 2 && t.Any(r => SeasonDataBuilder.Text(r.Get("Team.Name")) == _club))
                    .OrderByDescending(t => t.Count).FirstOrDefault();
                if (rows == null) return;
                int total = 0;
                foreach (var row in rows)
                {
                    string name = SeasonDataBuilder.Text(row.Get("Team.Name"));
                    if (name == null || !_tableTeams.Add(name)) return;
                    int n = SeasonDataBuilder.Int(row.Get("LeagueGamesPlayed")) ?? -1;
                    if (n < 0 || n > 200) return;
                    total += n;
                }
                if (total <= 0 || total % 2 != 0) return;
                _played = total / 2;
                string career = _career, div = _div;
                _last = Task.Run(() => LeagueSnapshot.Last(career, div));
            }

            private void ReadChunk(GameRecord raw)
            {
                // Same counters and table fallback as ReadWorldChunk. Do not use the scout parser:
                // even its optional attribute and ability handling is out of scope for this read.
                var comp = raw.Items(SeasonSpec.WorldComp).FirstOrDefault();
                var parent = _table ? comp?.Items(SeasonSpec.WorldStages).FirstOrDefault() : comp;
                if (parent == null) { Stop("no division"); return; }
                var teams = parent.Items(SeasonSpec.WorldTeams);
                if (!_table && _skip == 0 && teams.Count == 0) { _table = true; return; }
                int count = SeasonDataBuilder.Int(parent.Get("#n:" + SeasonSpec.WorldTeams)) ?? -1;
                if (count < 0) count = _count > 0 ? _count : _tableTeams.Count;
                if (count < _tableTeams.Count || (_count > 0 && count != _count) || teams.Count == 0 || _skip + teams.Count > count)
                {
                    Stop("incomplete league");
                    return;
                }
                _count = count;
                foreach (var item in teams)
                {
                    var team = _table ? item.Items(SeasonSpec.WorldTableTeam).FirstOrDefault() : item;
                    string name = SeasonDataBuilder.Text(team?.Get("Name"));
                    if (name == null || !_teams.Add(name)) { Stop("missing or repeated team"); return; }
                    long? clubId = TrophyPack.DatabaseId(team.Get("Club.UniqueId"));
                    bool ours = _clubId.HasValue && clubId.HasValue ? _clubId == clubId : name == _club;
                    var players = team.Items(SeasonSpec.WorldPlayers);
                    if (players.Count == 0) { Stop("missing roster"); return; }
                    foreach (var p in players) ReadPlayer(p, ours, name, clubId);
                }
                _skip += teams.Count;
                if (_skip < count) return;
                if (!_tableTeams.IsSubsetOf(_teams) || !_rows.Any(p => p.Ours) || !_rows.Any(p => !p.Ours))
                {
                    Stop("team coverage");
                    return;
                }
                _complete = true;
            }

            private void ReadPlayer(GameRecord raw, bool ours, string club, long? clubId)
            {
                string name = SeasonDataBuilder.Text(raw.Get("Name"));
                if (name == null) return;
                var player = new Player
                {
                    Id = MatchLineups.ReadPersonId(raw.Get(MatchLineups.PersonId)),
                    Name = name,
                    Club = club,
                    ClubId = clubId ?? TrophyPack.DatabaseId(raw.Get("Club.UniqueId")),
                    ContractEnd = SeasonDataBuilder.Date(raw.Get("FullContract.EndDate"))?.Date,
                    Position = SeasonDataBuilder.Text(raw.Get("BestPositionShortString")),
                    Minutes = SeasonDataBuilder.Int(raw.Get("Minutes.PropertyValue")) ?? SeasonDataBuilder.Int(raw.Get("Minutes")) ?? 0,
                    Ours = ours,
                };
                // Null is different from a genuine zero. Include low-minute players in the
                // availability probe; the worker applies each board's own thresholds.
                foreach (var (path, key) in Player.Numbers)
                    if (SeasonDataBuilder.Number(raw.Get(path)) is double v && double.IsFinite(v) && v >= 0)
                        player.Stats[key] = v;

                if (player.Id is long id)
                {
                    if (_ids.TryGetValue(id, out int index))
                    {
                        if (ours && !_rows[index].Ours) _rows[index] = player;
                        return;
                    }
                    _ids[id] = _rows.Count;
                }
                _rows.Add(player);
            }

            private void Publish()
            {
                string career = _career, date = _day, div = _div, season = _season;
                int played = _played;
                var players = _rows;
                _rows = new List<Player>();
                ClearSample();
                _saving = Task.Run(() => LeagueSnapshot.Save(career, date, div, season, played, players));
            }
        }
    }
}
