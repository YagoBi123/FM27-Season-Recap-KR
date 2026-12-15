using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace SeasonReview
{
    /// <summary>Opt-in PI discovery. Managed snapshots only. No game nodes, plugin callbacks or writes to FM.</summary>
    internal static class PiProbe
    {
        internal const int Parts = 4, PerPart = 12;
        private const string Locked = "PlayerInstructionGroupIsLocked", Selected = "SelectedPlayerInstruction",
            Options = "PlayerInstructionGroupOptions", Role = "PlayerFromTeamSelectionIndex.TacticsRoleName";
        private const string Off = "{\"ok\":false,\"why\":\"off\"}", Waiting = "{\"ok\":false,\"why\":\"notyet\"}";
        private static readonly object Gate = new();
        private static string _flag, _file, _owner, _json = Waiting;
        private static DateTime? _started;
        private static Batch _active;

        // Called before the HTTP thread starts. BepInEx paths are resolved by the plugin on the main thread.
        public static void Configure(string directory)
        {
            lock (Gate)
            {
                _flag = Path.Combine(directory, "ef-pi.flag");
                _file = Path.Combine(directory, "ef-pi-probe.txt");
            }
        }

        public static void Owner(string career, string club)
        {
            string who = string.IsNullOrWhiteSpace(club) ? null : (career ?? "") + "|" + club;
            lock (Gate)
            {
                if (_owner == who) return;
                _owner = who;
                _active = null;
                _started = null;
                _json = Waiting;
            }
        }

        public static bool Enabled => File.Exists(_flag);
        public static string Json
        {
            get
            {
                lock (Gate)
                {
                    if (Enabled) return _json;
                    _active = null;
                    _json = Waiting;
                    return Off;
                }
            }
        }

        internal sealed class Batch
        {
            public readonly DateTime Day;
            public readonly GameRecord[] Data = new GameRecord[Parts];
            public readonly long[] Ms = new long[Parts];
            public int Next;
            public bool Pending;
            public Batch(DateTime day) => Day = day;
        }

        internal sealed class Read
        {
            internal readonly Batch Batch;
            public readonly int Index;
            public readonly Stopwatch Clock = new();
            internal Read(Batch batch) { Batch = batch; Index = batch.Next; }
        }

        // Reserve before starting. Failure, cancellation or removing/recreating the flag cannot start a second batch that day.
        public static Read Take(DateTime day)
        {
            lock (Gate)
            {
                if (!Enabled) { _active = null; _json = Waiting; return null; }
                if (_owner == null) return null;
                if (_started != day.Date)
                {
                    _started = day.Date;
                    _active = new Batch(day.Date);
                    _json = Waiting;
                }
                if (_active == null || _active.Pending || _active.Next >= Parts) return null;
                _active.Pending = true;
                return new Read(_active);
            }
        }

        public static void Cancel(Read read)
        {
            lock (Gate)
                if (read != null && _active == read.Batch && _active.Next == read.Index)
                {
                    _active = null;
                    _json = Waiting;
                }
        }

        // Keep 12 tactic binds on each team scope, not 264 binds on one frame. The shared reader handles
        // four list replies per frame. 120 frames covers 22 teams + 264 tactics and still bounds absent values.
        internal static Spec Build(int part)
        {
            if (part < 0 || part >= Parts) throw new ArgumentOutOfRangeException(nameof(part));
            var spec = new Spec { RequestFrames = 120 }.Value("CurrentGameDate", "IsDuringMatch", "IsViewingMatch",
                SeasonSpec.Team + ".NextFixture.IsLiveMatch", SeasonSpec.Team + ".LastFixture.IsLiveMatch");
            spec.Object("GameCurrentManager", new Spec { CaptureHuman = true }.Value("UniqueId"), "PiHuman");
            for (int i = 0; i < MyTactic.Slots; i++)
            foreach (bool ip in new[] { true, false })
            {
                var team = new Spec().Context("Boolean", true).Context("team", Spec.Self).Context("human", Spec.Human);
                for (int g = part * PerPart; g < (part + 1) * PerPart; g++)
                {
                    var t = new Spec { OwnerTeamContext = true }.Context("TeamSelectionIndex", i)
                        .Context("InPossession", ip).Context("PlayerInstructionGroupID", g)
                        .Value(Locked, Selected, Options);
                    if (g % PerPart == 0) t.Value(Role, "CurrentRoleDropdown");
                    team.Object("Tactic", t, "g" + g);
                }
                spec.Object(SeasonSpec.Team, team, (ip ? "ip" : "oop") + i);
            }
            return spec;
        }

        public static Task Finish(Read read, GameRecord raw)
        {
            var b = read.Batch;
            read.Clock.Stop();
            lock (Gate)
            {
                if (_active != b || !b.Pending || b.Next != read.Index) return Task.CompletedTask;
                if (!Enabled || raw == null || raw.Get("IsDuringMatch") == "True" || raw.Get("IsViewingMatch") == "True"
                    || raw.Get(SeasonSpec.Team + ".NextFixture.IsLiveMatch") == "True"
                    || raw.Get(SeasonSpec.Team + ".LastFixture.IsLiveMatch") == "True"
                    || (GameText.TryParseGameDate(raw.Get("CurrentGameDate"), out var at) && at.Date != b.Day))
                {
                    _active = null;
                    return Task.CompletedTask;
                }
                b.Data[b.Next] = raw;
                b.Ms[b.Next++] = read.Clock.ElapsedMilliseconds;
                b.Pending = false;
                if (b.Next < Parts) return Task.CompletedTask;
                string file = _file;
                // All four reads have released their game bindings. Parse, encode and write only managed data.
                return Task.Run(() => Publish(b, file));
            }
        }

        private static string Field(GameRecord record, string key)
        {
            string value = record?.Get(key + ".PropertyValue");
            if (string.IsNullOrWhiteSpace(value)) value = record?.Get(key);
            if (string.IsNullOrWhiteSpace(value)) return null;
            int n = Math.Min(120, value.Length);
            if (char.IsHighSurrogate(value[n - 1])) n--;
            return value.Substring(0, n).Replace('\t', ' ').Replace('\r', ' ').Replace('\n', ' ');
        }

        private static string Format(Batch b, StringBuilder text)
        {
            var slots = Enumerable.Range(0, MyTactic.Slots).Select(i => new
            {
                i, ip = new Dictionary<int, bool>(), oop = new Dictionary<int, bool>()
            }).ToArray();
            int answers = 0, locks = 0;
            text.Append("# day=").AppendLine(b.Day.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture));
            text.AppendLine("slot\tphase\tgroup\trole\tlocked\tselected\toptions");
            for (int p = 0; p < Parts; p++)
            {
                text.AppendLine($"# read={p + 1}/{Parts} wallMs={b.Ms[p]}");
                foreach (var slot in slots)
                foreach (string phase in new[] { "ip", "oop" })
                {
                    var team = b.Data[p].Items(phase + slot.i).FirstOrDefault();
                    if (team == null) continue;
                    int first = p * PerPart;
                    var who = team.Items("g" + first).FirstOrDefault();
                    var role = Field(who, "CurrentRoleDropdown.DisplayValue") ?? Field(who, Role) ?? Field(who, "CurrentRoleDropdown");
                    for (int g = first; g < first + PerPart; g++)
                    {
                        var r = team.Items("g" + g).FirstOrDefault();
                        string val = Field(r, Locked), selected = Field(r, Selected), options = Field(r, Options);
                        if (val == null && selected == null && options == null) continue;
                        answers++;
                        text.AppendLine($"{slot.i}\t{phase}\t{g}\t{role}\t{val}\t{selected}\t{options}");
                        if (!bool.TryParse(val, out bool locked) && val != "0" && val != "1") continue;
                        (phase == "ip" ? slot.ip : slot.oop)[g] = locked || val == "1";
                        locks++;
                    }
                }
            }
            text.AppendLine($"# answers={answers} booleans={locks}");
            return JsonSerializer.Serialize(new { ok = locks > 0, slots });
        }

        private static void Publish(Batch b, string file)
        {
            string temp = null;
            try
            {
                lock (Gate) if (_active != b || !Enabled) return;
                var text = new StringBuilder();
                string json = Format(b, text);
                temp = file + "." + Guid.NewGuid().ToString("N") + ".tmp";
                if (!Enabled) return;
                File.WriteAllText(temp, text.ToString(), new UTF8Encoding(false));
                lock (Gate)
                {
                    if (_active != b || !Enabled) return;
                    File.Move(temp, file, true);
                    _json = json;
                }
            }
            catch (Exception)
            {
                lock (Gate) if (_active == b) _json = "{\"ok\":false,\"why\":\"probe\"}";
            }
            finally
            {
                lock (Gate) if (_active == b) _active = null;
                try { if (temp != null && File.Exists(temp)) File.Delete(temp); } catch (Exception) { }
            }
        }
    }
}
