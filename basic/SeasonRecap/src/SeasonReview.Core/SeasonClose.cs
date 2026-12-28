using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Runtime.CompilerServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace SeasonReview
{
    /// <summary>
    /// close-v1 (PC 12-27: a finished recap went on changing in June: loan players left it, the league table and the
    /// media prediction became next season's, the money was next season's). FM keeps the old season's name for weeks after
    /// it has moved on, so what a finished season looked like is remembered here and put back when a later read lost it.
    /// Works on a copy of the read; the read itself is never changed.
    /// </summary>
    internal static class SeasonClose
    {
        /// <summary>Where the closed seasons are kept (the report folder); null = nothing is remembered.</summary>
        public static string Root;

        internal sealed class Row
        {
            public Dictionary<string, string> V { get; set; } = new();
            public Dictionary<string, List<Row>> L { get; set; }
        }

        internal sealed class Kept
        {
            public string Date { get; set; }
            public int Matches { get; set; }
            /// <summary>FM has moved on to the next season: nothing here is refreshed any more.</summary>
            public bool Closed { get; set; }
            public Dictionary<string, string> Values { get; set; } = new();
            public Dictionary<string, List<Row>> Lists { get; set; } = new();
            public string Stats { get; set; }
        }

        private const string Club = SeasonSpec.Club, Now = "ThisSeason", Before = "LastSeason";
        private const string OutOnLoan = Club + ".PlayersOutOnLoanCount";
        private static readonly string[] Money = { "TotalIncome", "TotalExpenditure" };
        private static readonly string[] Tables = { SeasonSpec.Stages, SeasonSpec.AllStages };
        private static readonly string[] Whole = { SeasonSpec.MediaPredictions, SeasonSpec.Objectives };
        private static readonly string[] Books = { SeasonSpec.IncomeBreakdown, SeasonSpec.ExpenditureBreakdown };

        private static readonly object Gate = new();
        private static string _key;
        private static Kept _kept;
        private static bool _dirty;   // changed inside a read that may not write (the in-game panel): the next one that may, does

        // The player numbers that belong to a read of a finished season. Their day may differ from the read's: nothing is played any more,
        // but the scores asked for the same day and changed from read to read (Beadle 86, 79, 79 on 5/28, 6/1 and 6/4).
        private static readonly ConditionalWeakTable<SeasonData, string> Numbers = new();

        /// <summary>The finished season's player numbers for this read; null = the season goes on, or none came yet.</summary>
        public static string NumbersOf(SeasonData d) => d != null && Numbers.TryGetValue(d, out var json) ? json : null;

        // The save's own name: a linked save gets its group's name (CareerLinks) between the read and its player numbers.
        private static string KeyOf(SeasonData d) =>
            d == null || d.Career == null || d.Club == null || d.Season == null ? null
            : JsonSerializer.Serialize(new[] { d.SaveName ?? d.Career, d.CareerStart, d.Club, d.Division, d.Season });

        /// <summary>The read to build the recap from: the read itself, or a copy with the finished season put back.</summary>
        public static GameRecord Settle(GameRecord r, SeasonData d, Action<string> log)
        {
            if (Root == null || !d.SeasonComplete || d.Date is not DateTime day || KeyOf(d) is not string key) return r;
            lock (Gate)
            {
                if (_key != key) { _kept = Load(key, log); _key = key; _dirty = false; }
                var kept = _kept;
                // An earlier day or fewer matches: an older save was loaded, so the remembered one is not this season's story.
                if (kept != null && (!DateTime.TryParse(kept.Date, System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out var at)
                    || day.Date < at.Date || d.Matches.Count < kept.Matches)) kept = null;
                bool table = HasTable(r, d);
                bool moneyMoved = MoneyMoved(r, kept);
                bool moved = kept != null && (kept.Closed || moneyMoved || !table && HasTable(kept, d))
                             || SeasonEnd.HasReachedFinalReviewDate(d.Season, day);
                if (!moved && table)
                {
                    // Still this season: remember it as it is now, and never lose a player who has left in between.
                    var fresh = Take(r, d, day);
                    if (kept != null)
                    {
                        AddMissing(fresh.Lists, kept.Lists, SeasonSpec.Players);
                        foreach (var side in new[] { SeasonSpec.TransfersIn, SeasonSpec.TransfersOut }) AddMissing(fresh.Lists, kept.Lists, side);
                        fresh.Stats = kept.Stats;
                    }
                    _dirty |= kept == null || kept.Date != fresh.Date;
                    _kept = kept = fresh;
                }
                else if (kept != null && !kept.Closed && moved)
                {
                    kept.Closed = true;
                    _dirty = true;
                    log?.Invoke("[close] the finished season " + d.Season + " stays as it was on " + kept.Date);
                }
                if (_dirty && kept != null) Save(key, kept, log);
                if (kept?.Stats != null) Numbers.AddOrUpdate(d, kept.Stats);
                return kept == null && !moneyMoved ? r : Merge(r, kept, table, moneyMoved);
            }
        }

        /// <summary>The season's player numbers for the web app and the scores: the ones of the finished season once it is closed.</summary>
        public static string Stats(string json, SeasonData d)
        {
            if (Root == null || d == null || !d.SeasonComplete || KeyOf(d) is not string key) return json;
            lock (Gate)
            {
                if (_kept == null || _key != key) return json;
                // FM can be in the next season at the very first read: then the first numbers that come are the ones to keep.
                if (_kept.Closed && _kept.Stats != null) json = _kept.Stats;
                Numbers.AddOrUpdate(d, json);
                if (_kept.Stats == json) return json;
                _kept.Stats = json;
                _dirty = true;
            }
            // Asked for on the game's thread: packing the file waits for nobody.
            Task.Run(() => { lock (Gate) if (_key == key && _dirty && _kept != null) Save(key, _kept, null); });
            return json;
        }

        internal static void Forget() { lock (Gate) { _key = null; _kept = null; } }

        private static Kept Take(GameRecord r, SeasonData d, DateTime day)
        {
            var k = new Kept { Date = day.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture), Matches = d.Matches.Count };
            bool begun = MoneyMoved(r, null);   // the money is the next season's already: not this season's to remember
            if (!begun) foreach (var m in Money)
                foreach (var season in new[] { Now, Before })
                    if (r.Get(Club + "." + m + season) is string v) k.Values[Club + "." + m + season] = v;
            if (!begun && r.Get(Club + ".TransferExpenditureThisSeason") is string spent) k.Values[Club + ".TransferExpenditureThisSeason"] = spent;
            if (r.Get(OutOnLoan) is string away) k.Values[OutOnLoan] = away;
            foreach (var name in Tables.Concat(Whole).Concat(begun ? Array.Empty<string>() : Books).Append(SeasonSpec.Players))
                if (r.Items(name) is { Count: > 0 } rows) k.Lists[name] = rows.Select(Pack).ToList();
            var deals = r.Items(SeasonSpec.Transfers).FirstOrDefault();
            if (deals != null)
                foreach (var side in new[] { SeasonSpec.TransfersIn, SeasonSpec.TransfersOut })
                    if (deals.Items(side) is { Count: > 0 } rows) k.Lists[side] = rows.Select(Pack).ToList();
            return k;
        }

        private static GameRecord Merge(GameRecord r, Kept kept, bool table, bool moneyMoved)
        {
            var copy = Copy(r);
            if (moneyMoved)
            {
                // FM's own "last season" column is the finished season now; the season before that is only known when it was kept.
                foreach (var m in Money)
                {
                    copy.Values[Club + "." + m + Now] = r.Get(Club + "." + m + Before) ?? Value(kept, m + Now);
                    copy.Values[Club + "." + m + Before] = Value(kept, m + Before);
                }
                copy.Values[Club + ".TransferExpenditureThisSeason"] = Value(kept, "TransferExpenditureThisSeason");
                foreach (var name in Books)
                    copy.Lists[name] = r.Items(name + Before) is { Count: > 0 } last ? last : Rows(kept, name);
            }
            if (kept == null) return copy;
            if (kept.Closed)
            {
                if (!table) foreach (var name in Tables) copy.Lists[name] = Rows(kept, name);
                foreach (var name in Whole) if (kept.Lists.ContainsKey(name)) copy.Lists[name] = Rows(kept, name);
            }
            // The loans end on the last day too: who spent the season elsewhere is not a man of ours because he is back.
            if (kept.Closed && kept.Values.TryGetValue(OutOnLoan, out var away)) copy.Values[OutOnLoan] = away;
            copy.Lists[SeasonSpec.Players] = Players(r.Items(SeasonSpec.Players), Rows(kept, SeasonSpec.Players), kept.Closed);
            // FM sometimes hands over no transfer page at all (the read on the review day itself): the kept deals stand in for it.
            var deals = r.Items(SeasonSpec.Transfers).FirstOrDefault() ?? new GameRecord();
            if (kept.Lists.ContainsKey(SeasonSpec.TransfersIn) || kept.Lists.ContainsKey(SeasonSpec.TransfersOut))
            {
                var both = Copy(deals);
                foreach (var side in new[] { SeasonSpec.TransfersIn, SeasonSpec.TransfersOut })
                {
                    var rows = deals.Items(side);
                    var known = new HashSet<string>(rows.Select(Who));
                    var gone = Rows(kept, side).Where(x => known.Add(Who(x))).ToList();
                    if (gone.Count > 0) both.Lists[side] = rows.Concat(gone).ToList();
                }
                copy.Lists[SeasonSpec.Transfers] = new List<GameRecord> { both };
            }
            return copy;
        }

        // Who is here now keeps today's contract and squad number; his season is the finished one if FM has started him again.
        private static List<GameRecord> Players(List<GameRecord> now, List<GameRecord> kept, bool closed)
        {
            var old = new Dictionary<string, GameRecord>();
            foreach (var p in kept) old[Who(p)] = p;
            var all = new List<GameRecord>();
            foreach (var p in now)
            {
                if (!old.Remove(Who(p), out var was) || !closed && !(Apps(was) > Apps(p))) { all.Add(p); continue; }
                var one = Copy(p);
                if (closed) foreach (var loan in Loan) one.Values[loan] = was.Get(loan);
                if (Apps(was) > Apps(p)) foreach (var v in was.Values)
                    if (v.Key.EndsWith(Now, StringComparison.Ordinal) || v.Key.StartsWith("Minutes", StringComparison.Ordinal)) one.Values[v.Key] = v.Value;
                all.Add(one);
            }
            all.AddRange(kept.Where(p => old.ContainsKey(Who(p))));
            return all;
        }

        private static readonly string[] Loan = { "LoanClub.Name", "IsLoanIn", "OnLoanFrom.Name" };

        private static int Apps(GameRecord p) => SeasonDataBuilder.Int(p.Get("ClubAppearancesThisSeason")) ?? 0;

        private static string Who(GameRecord p) =>
            (MatchLineups.ReadPersonId(p.Get(MatchLineups.PersonId)) is uint id && id != 0 ? "#" + id
            : SeasonDataBuilder.Text(p.Get("Name")) ?? SeasonDataBuilder.Text(p.Get("Player.Name")) ?? "?")
            + "|" + (p.Get("Date") ?? "");

        // What is spent in a season only grows, so less than before is another season's column.
        // Without anything remembered only a clear drop on both sides counts (a season that has just begun).
        private static bool MoneyMoved(GameRecord r, Kept kept)
        {
            double? In(string season) => SeasonDataBuilder.Number(r.Get(Club + ".TotalIncome" + season));
            double? Out(string season) => SeasonDataBuilder.Number(r.Get(Club + ".TotalExpenditure" + season));
            if (Out(Now) is not double spent) return false;
            if (kept != null && SeasonDataBuilder.Number(Value(kept, "TotalExpenditureThisSeason")) is double was && Math.Abs(spent) < Math.Abs(was) * 0.9)
                return true;
            return In(Now) is double got && In(Before) is double had && Out(Before) is double paid
                && Math.Abs(got) < Math.Abs(had) * 0.4 && Math.Abs(spent) < Math.Abs(paid) * 0.4;
        }

        private static bool HasTable(GameRecord r, SeasonData d) => Rowed(SeasonDataBuilder.TableStages(r), d);
        private static bool HasTable(Kept kept, SeasonData d)
        {
            var r = new GameRecord();
            foreach (var name in Tables) r.Lists[name] = Rows(kept, name);
            return HasTable(r, d);
        }
        private static bool Rowed(IEnumerable<GameRecord> stages, SeasonData d)
        {
            int league = d.Matches.Count(m => m.League);
            return stages.Any(s => s.Items(SeasonSpec.LeagueTable).Any(row => SeasonDataBuilder.Text(row.Get("Team.Name")) == d.Club
                && (SeasonDataBuilder.Int(row.Get("LeagueGamesPlayed")) ?? 0) >= league));
        }

        private static void AddMissing(Dictionary<string, List<Row>> to, Dictionary<string, List<Row>> from, string name)
        {
            if (!from.TryGetValue(name, out var old)) return;
            if (!to.TryGetValue(name, out var rows)) to[name] = rows = new List<Row>();
            var known = new HashSet<string>(rows.Select(x => Who(Unpack(x))));
            rows.AddRange(old.Where(x => known.Add(Who(Unpack(x)))));
        }

        private static string Value(Kept kept, string name) =>
            kept != null && kept.Values.TryGetValue(Club + "." + name, out var v) ? v : null;
        private static List<GameRecord> Rows(Kept kept, string name) =>
            kept != null && kept.Lists.TryGetValue(name, out var rows) ? rows.Select(Unpack).ToList() : new List<GameRecord>();

        private static GameRecord Copy(GameRecord r)
        {
            var c = new GameRecord { IsAwardDefinition = r.IsAwardDefinition };
            foreach (var v in r.Values) c.Values[v.Key] = v.Value;
            foreach (var v in r.Lists) c.Lists[v.Key] = v.Value;
            foreach (var v in r.ListNotes) c.ListNotes[v.Key] = v.Value;
            return c;
        }

        // Current / potential ability is only for who asked to see it: it is never written down.
        private static Row Pack(GameRecord r)
        {
            var row = new Row();
            foreach (var v in r.Values)
                if (v.Value != null && !HiddenValues.AbilityPaths.Contains(v.Key)) row.V[v.Key] = v.Value;
            if (r.Lists.Count > 0) row.L = r.Lists.ToDictionary(x => x.Key, x => x.Value.Select(Pack).ToList());
            return row;
        }

        private static GameRecord Unpack(Row row)
        {
            var r = new GameRecord();
            foreach (var v in row.V) r.Values[v.Key] = v.Value;
            if (row.L != null) foreach (var x in row.L) r.Lists[x.Key] = x.Value.Select(Unpack).ToList();
            return r;
        }

        private static string PathOf(string key) =>
            Path.Combine(Root, "season-close", Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(key))).Substring(0, 24) + ".json.gz");

        private static Kept Load(string key, Action<string> log)
        {
            try
            {
                var path = PathOf(key);
                if (!File.Exists(path)) return null;
                using var file = File.OpenRead(path);
                using var zip = new GZipStream(file, CompressionMode.Decompress);
                return JsonSerializer.Deserialize<Kept>(zip);
            }
            catch (Exception e) { log?.Invoke("[close] the finished season could not be read back: " + e.Message); return null; }
        }

        private static void Save(string key, Kept kept, Action<string> log)
        {
            if (DiskWrites.Forbidden) return;
            var path = PathOf(key);
            string part = path + ".tmp";
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(path));
                using (var file = File.Create(part))
                using (var zip = new GZipStream(file, CompressionLevel.Fastest)) JsonSerializer.Serialize(zip, kept);
                File.Move(part, path, overwrite: true);
                _dirty = false;
            }
            catch (Exception e)
            {
                log?.Invoke("[close] the finished season could not be kept: " + e.Message);
                try { File.Delete(part); } catch (Exception) { }
            }
        }
    }
}
