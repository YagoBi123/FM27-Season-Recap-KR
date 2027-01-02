using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>my-tac-v1 (jacob 12-12 "내가 지금 쓰는 전술 보는 기능도 없고"): the tactic the manager is using in FM right now,
    /// read the way FM's own tactics screen shows it (name, slots 1–3, shape in / out of possession, mentality, team instructions,
    /// each slot's two roles and player, FM's own familiarity). READ ONLY: nothing is ever sent to the game.
    /// Its own small read, once per game day or when the 야고비 window opens 전술 › 내 전술, never during a match.
    /// The first build also keeps the raw strings (capped) so the PC check can confirm the value formats.</summary>
    internal static class MyTactic
    {
        public const string Human = "TacHuman";
        // FM27 27.2: GameCurrentManagerClubTeam.Tactic (TeamTacticReference) declares a context named "Boolean".
        // PC 12-12 (Venezia, 27.2.0): with the context on the tactic's own item the list came back empty all three ways → the
        // context belongs to the TEAM's scope (where "Tactic" is resolved). v2 reads the team four ways, the first that answers wins:
        // A = no context, B = Boolean true, C = Boolean false, D = Boolean true + team/human (like the squad read).
        // PC v3 (12-12, Venezia 27.2.0): only D answered (A/B/C = 0 items) → v4 reads D alone.
        public static readonly string[] Holders = { "TacD" };
        public static readonly string[] Teams = { "TacIpD" };
        public const string Ip = "TacIp", Oop = "TacOop", Men = "TacMen", Slot = "TacSlot";
        public const int Slots = 11;

        /// <summary>FM's team instructions (UInt32 values; the window turns them into FM's Korean words).</summary>
        public static readonly string[] Instructions =
        {
            "BuildUpStrategy", "PassingDirectness", "Tempo", "TacticWidth", "ProgressThrough", "CreativeFreedom", "Dribbling",
            "PassReception", "SupportingRuns", "SupportingRunsCombined", "SupportingRunsSecondary", "CrossingStyle", "CrossEngagement",
            "ShotsFromDistance", "Patience", "AttackingTransition", "DefensiveTransition", "GoalKicks", "GoalkeeperDistributionSpeed",
            "GoalkeeperDistributionTarget", "PreventGKShort", "LineOfEngagement", "DefensiveLine", "DefensiveLineBehaviour",
            "PressingTrigger", "PressingTrap", "Tackling", "TimeWasting", "StoppageStrategy", "Marking", "TacticalIntensity",
        };

        // EF-1: use the direct value first and fall back per field, not per object.
        private const string Cx = "TacticComplexity.";
        private const string NestedCx = Te + "TacticalUnderstanding.TacticalComplexity.";
        private const string Comp = Te + "TacticalUnderstanding.TacticalComprehension.";
        private static readonly (string Key, string Path)[] Complexity =
        {
            ("overall", "OverallEffectiveness"), ("team", "TeamInstructionComplexity"),
            ("player", "PlayerInstructionComplexity"), ("opp", "OppositionInstructionComplexity"),
        };
        private static readonly (string Key, string Path)[] Comprehension =
        {
            ("overall", "OverallEffectiveness"), ("attrs", "Attributes"), ("exposure", "MatchExposure"),
        };

        /// <summary>FM's 전술 효과 areas (TacticalEffectiveness › TacticalUnderstanding).</summary>
        public static readonly string[] Areas =
        {
            "InPossessionShape", "OutOfPossessionShape", "BuildUpStrategy", "ChanceCreation", "PassingStyle",
            "PressingIntensity", "LineOfEngagement", "PressingTrap",
        };
        private const string Te = "TacticalEffectiveness.";
        private static readonly string[] Score = { "MaxValue", "MinValue", "RecentChange", "UsesRange" };

        internal static readonly string[] Head =
        {
            "Name", "HasTactic", "CurrentTacticSlot", "CurrentTacticSlotName", "TacticSlot1Name", "TacticSlot2Name", "TacticSlot3Name",
            "TacticSlot1Valid", "TacticSlot2Valid", "TacticSlot3Valid", "TacticCount", "Mentality", "MentalityString", "TacticalStyle",
            "FormationName", "FormationNameNoWords", "Formation",
        };

        private static IEnumerable<string> FamiliarityPaths()
        {
            foreach (var s in Score) yield return Te + "OverallEffectiveness." + s;
            foreach (var s in Score) yield return Te + "TacticalUnderstanding.OverallEffectiveness." + s;
            foreach (var s in Score) yield return Te + "PlayerBuyIn.OverallEffectiveness." + s;
            foreach (var a in Areas)
            {
                yield return Te + "TacticalUnderstanding." + a + ".MaxValue";
                yield return Te + "TacticalUnderstanding." + a + ".MinValue";
                yield return Te + "TacticalUnderstanding." + a + ".OverallEffectiveness.MaxValue";
                yield return Te + "TacticalUnderstanding." + a + ".OverallEffectiveness.MinValue";
            }
            foreach (var end in new[] { ".MaxValue", ".MinValue" })
            {
                foreach (var field in Complexity)
                {
                    yield return Cx + field.Path + end;
                    yield return NestedCx + field.Path + end;
                }
                foreach (var field in Comprehension) yield return Comp + field.Path + end;
            }
        }

        // v4: positions and roles come as FM's bit masks (PC v3) → also each man's role NAME (Person.TacticsRoleName, ctx team),
        // so the tactic and its men carry the team context down (OwnerTeamContext).
        private static Spec Tactic(object possession) =>
            new Spec { OwnerTeamContext = true }.Context("human", Spec.Human).Context("InPossession", possession)
                .Value(Head).Value(Instructions).Value(FamiliarityPaths().ToArray())
                .List("TacticalPositionsCombined", new Spec { OwnerTeamContext = true }.Value("IPPosition", "IPRole", "OOPPosition", "OOPRole", "Person.Name", "Person.UniqueId",
                    "Person.TacticsRoleName", "Player.TacticsRoleName",
                    "PlayerIndex", "TeamSelectionIndex", "IsGoalkeeper", "Position", "TacticalPositionShiftHorizontal", "TacticalPositionShiftVertical"), Slots, Men);

        /// <summary>The read: the manager first (for FM's 'human' context), then the team's tactic three ways, the shape out of
        /// possession, and each of the 11 slots asked by its index (the per-slot roles FM's tactics screen shows).</summary>
        public static Spec Build()
        {
            var spec = new Spec();
            spec.Lists.Add(new ListSpec { Path = "GameCurrentManager", Key = Human, Item = new Spec { CaptureHuman = true }.Value("UniqueId"), MaxItems = 1 });
            for (int v = 0; v < Teams.Length; v++)
            {
                var team = new Spec().Context("Boolean", true).Context("team", Spec.Self).Context("human", Spec.Human);
                team.List("Tactic", Tactic(true), 1, Holders[v])
                    .List("Tactic", new Spec().Context("InPossession", false).Value("FormationName", "FormationNameNoWords", "Formation"), 1, Oop);
                for (int i = 0; i < Slots; i++)
                    team.List("Tactic", new Spec { OwnerTeamContext = true }.Context("TeamSelectionIndex", i).Context("InPossession", true)
                        .Value("IPRole", "OOPRole", "IPPosition", "OOPPosition", "PositionRole", "PlayerFromTeamSelectionIndex.Name",
                            "PlayerFromTeamSelectionIndex.UniqueId", "PlayerFromTeamSelectionIndex.TacticsRoleName", "CurrentRoleDropdown", "IsPlayerOnPitch"), 1, Slot + i);
                spec.Object(SeasonSpec.Team, team, Teams[v]);
            }
            spec.Value("CurrentGameDate", SeasonSpec.Club + ".MainTeamTactic");
            return spec;
        }

        // ── when to read ──
        private static readonly object Gate = new();
        private static string _json;
        private static DateTime? _day;
        private static DateTime _started = DateTime.MinValue;
        private static volatile bool _requested;
        private static volatile bool _asked;   // Fable 12-12: no daily read for someone who never opens 전술 › 내 전술
        private static string _who;            // career|club the JSON belongs to: a save switch or new career drops it

        /// <summary>Due: the window asked (전술 tab opened, at most once a minute), or nothing yet for this game day.</summary>
        public static bool Wants(DateTime? gameDate, bool clientActive)
        {
            lock (Gate)
            {
                if (!clientActive || DateTime.UtcNow - _started < TimeSpan.FromSeconds(60)) return false;
                if (_requested) return true;
                return _asked && gameDate is DateTime d && (_day == null || _day.Value.Date != d.Date);
            }
        }
        /// <summary>Called before the read starts: also takes the day, so a read whose date comes back empty (or never calls back) is not repeated every minute.</summary>
        public static void Started(DateTime? gameDate = null) { lock (Gate) { _started = DateTime.UtcNow; if (gameDate != null) _day = gameDate; } _requested = false; }
        public static string Request() { _requested = true; _asked = true; return "{\"ok\":true}"; }
        /// <summary>tac-follow-v1: 지금 갱신 reads the tactic again too, for a window that has used it.</summary>
        public static void Again() { if (_asked) _requested = true; }
        /// <summary>pp-form-fb-v1: the in-FM board's 포메이션 tab was looked at: from now on read once per game day (no read now).</summary>
        public static void AskDaily() { _asked = true; }
        /// <summary>The save the dashboard reads now; a different career or club drops the old tactic (and reads again if the window asked before).</summary>
        public static void Owner(string career, string club)
        {
            string who = (career ?? "") + "|" + (club ?? "");
            bool again = false;
            lock (Gate)
            {
                if (_who != null && _who != who) { _json = null; _day = null; _started = DateTime.MinValue; again = _asked; }
                _who = who;
            }
            if (again) _requested = true;
        }
        public static string Json { get { lock (Gate) return _json ?? "{\"ok\":false,\"why\":\"notyet\"}"; } }
        public static void Reset() { lock (Gate) { _json = null; _day = null; _started = DateTime.MinValue; _who = null; } _requested = false; _asked = false; }

        public static void Publish(GameRecord raw)
        {
            string json = BuildJson(raw, out var day);
            lock (Gate) { _json = json; _day = day ?? _day; }
        }

        // ── what the window gets ──
        internal sealed class Result
        {
            public bool ok;
            public string at, via, name, slotName, ip, oop, mentality, style, why;
            public DateTime readAt = DateTime.UtcNow;  // EF-7: actual sample time, distinct from the in-game date at.
            public int? slot;
            public List<string> slots = new();
            public Dictionary<string, string> ti = new();
            public List<Man> men = new();
            public Fam fam;
            public Intensity intensity;
            public Dictionary<string, string> raw;   // first build only: the PC check reads it
        }
        internal sealed class Man { public int i; public string name, ipPos, ipRole, oopPos, oopRole, roleName, roleDrop; public long? id; }
        internal sealed class Intensity { public string raw; }
        internal sealed class Fam
        {
            public int? overall, understanding, buyIn;
            public Dictionary<string, int> areas = new();
            public Dictionary<string, int> cx, comp;
        }

        private static readonly JsonSerializerOptions Options = new() { IncludeFields = true, DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull };

        internal static string BuildJson(GameRecord raw, out DateTime? day)
        {
            day = SeasonDataBuilder.Date(raw.Get("CurrentGameDate"));
            var r = new Result { at = day?.ToString("yyyy-MM-dd") };
            try
            {
                GameRecord team = null, t = null;
                for (int v = 0; v < Teams.Length; v++)
                {
                    var tm = raw.Items(Teams[v]).FirstOrDefault();
                    if (tm == null) continue;
                    team ??= tm;
                    var h = tm.Items(Holders[v]).FirstOrDefault();
                    if (h != null && (T(h, "Name") != null || T(h, "FormationName") != null)) { team = tm; t = h; r.via = Holders[v]; break; }
                }
                if (team == null) { r.why = "noteam"; return JsonSerializer.Serialize(r, Options); }
                r.raw = Raw(raw, t);
                if (t == null) { r.why = "notactic"; return JsonSerializer.Serialize(r, Options); }
                r.ok = true;
                r.name = T(t, "Name");
                r.slot = Int(t, "CurrentTacticSlot");
                r.slotName = T(t, "CurrentTacticSlotName");
                for (int i = 1; i <= 3; i++) r.slots.Add(T(t, "TacticSlot" + i + "Name") ?? "");
                r.ip = T(t, "FormationNameNoWords") ?? T(t, "FormationName");
                var oop = team.Items(Oop).FirstOrDefault();
                if (oop != null) r.oop = T(oop, "FormationNameNoWords") ?? T(oop, "FormationName");
                r.mentality = T(t, "MentalityString") ?? T(t, "Mentality");
                r.style = T(t, "TacticalStyle");
                foreach (var k in Instructions) if (T(t, k) is string v) r.ti[k] = v;
                if (RawIntensity(t) is string intensity) r.intensity = new Intensity { raw = intensity };
                // the 11 slots: the combined list when FM answers it, else one read per index
                var listed = t.Items(Men);
                for (int i = 0; i < Slots; i++)
                {
                    GameRecord a = listed.FirstOrDefault(x => Int(x, "TeamSelectionIndex") == i);
                    var b = team.Items(Slot + i).FirstOrDefault();
                    var m = new Man
                    {
                        i = i,
                        name = (a != null ? T(a, "Person.Name") : null) ?? (b != null ? T(b, "PlayerFromTeamSelectionIndex.Name") : null),
                        ipPos = (a != null ? T(a, "IPPosition") : null) ?? (b != null ? T(b, "IPPosition") : null),
                        ipRole = (a != null ? T(a, "IPRole") : null) ?? (b != null ? T(b, "IPRole") ?? T(b, "PositionRole") : null),
                        oopPos = (a != null ? T(a, "OOPPosition") : null) ?? (b != null ? T(b, "OOPPosition") : null),
                        oopRole = (a != null ? T(a, "OOPRole") : null) ?? (b != null ? T(b, "OOPRole") : null),
                        id = Long(a, "Person.UniqueId") ?? Long(b, "PlayerFromTeamSelectionIndex.UniqueId"),
                        roleName = (a != null ? T(a, "Person.TacticsRoleName") ?? T(a, "Player.TacticsRoleName") : null) ?? (b != null ? T(b, "PlayerFromTeamSelectionIndex.TacticsRoleName") : null),
                        roleDrop = b != null ? T(b, "CurrentRoleDropdown") : null,
                    };
                    if (m.name != null || m.ipRole != null || m.ipPos != null) r.men.Add(m);
                }
                // form-one-v1: what FM calls these places is their name on every screen
                Formations.Learn(r.ip, r.men.Select(m => Place(m.ipPos))); Formations.Learn(r.oop, r.men.Select(m => Place(m.oopPos)));
                var f = new Fam
                {
                    overall = Pct(t, Te + "OverallEffectiveness"),
                    understanding = Pct(t, Te + "TacticalUnderstanding.OverallEffectiveness"),
                    buyIn = Pct(t, Te + "PlayerBuyIn.OverallEffectiveness"),
                };
                foreach (var a in Areas)
                    if ((Pct(t, Te + "TacticalUnderstanding." + a + ".OverallEffectiveness") ?? Pct(t, Te + "TacticalUnderstanding." + a)) is int v) f.areas[a] = v;
                foreach (var field in Complexity)
                    if ((Pct(t, Cx + field.Path) ?? Pct(t, NestedCx + field.Path)) is int n) (f.cx ??= new())[field.Key] = n;
                foreach (var field in Comprehension)
                    if (Pct(t, Comp + field.Path) is int n) (f.comp ??= new())[field.Key] = n;
                if (f.overall != null || f.understanding != null || f.areas.Count > 0 || f.cx != null || f.comp != null) r.fam = f;
            }
            catch (Exception e) { r.ok = false; r.why = "error:" + e.GetType().Name; }
            return JsonSerializer.Serialize(r, Options);
        }

        private static string Place(string raw) => int.TryParse(raw, out int mask) && mask > 0 ? (mask & 0x7fff) switch
        {
            1 => "GK", 2 => "SW", 4 => "DR", 8 => "DL", 16 => "DC", 32 => "WBR", 64 => "WBL", 128 => "DMC", 256 => "MR", 512 => "ML", 1024 => "MC",
            2048 => "AMR", 4096 => "AML", 8192 => "AMC", 16384 => "STC", _ => null
        } : raw;

        private static string T(GameRecord r, string path)
        {
            if (r == null) return null;
            string v = SeasonDataBuilder.Text(r.Get(path + ".PropertyValue")) ?? SeasonDataBuilder.Text(r.Get(path));
            return string.IsNullOrWhiteSpace(v) ? null : v.Trim();
        }
        private static int? Int(GameRecord r, string path) => SeasonDataBuilder.Number(r?.Get(path)) is double d && d >= -1000 && d <= 100000 ? (int?)Math.Round(d) : null;
        private static long? Long(GameRecord r, string path) => r == null ? null : long.TryParse(r.Get(path), out var n) && n > 0 ? n : null;
        /// <summary>FM shows familiarity as a bar (0–100, or a range MinValue–MaxValue): the top of the range, as FM's bar does.</summary>
        private static int? Pct(GameRecord r, string scorePath)
        {
            double? v = SeasonDataBuilder.Number(r.Get(scorePath + ".MaxValue")) ?? SeasonDataBuilder.Number(r.Get(scorePath + ".MinValue"));
            return v is double d && d >= 0 && d <= 100 ? (int?)Math.Round(d) : null;
        }

        private static string Cap(string s, int limit)
        {
            if (string.IsNullOrWhiteSpace(s)) return null;
            if (s.Length <= limit) return s;
            return s.Substring(0, char.IsHighSurrogate(s[limit - 1]) ? limit - 1 : limit);
        }
        private static string RawIntensity(GameRecord t) =>
            Cap(t?.Get("TacticalIntensity"), 40) ?? Cap(t?.Get("TacticalIntensity.PropertyValue"), 40);

        // One append to the normal tactic log, never another binding read. Pairs are raw MaxValue/MinValue.
        internal static string DetailLog(GameRecord raw)
        {
            var t = raw.Items(Teams[0]).FirstOrDefault()?.Items(Holders[0]).FirstOrDefault();
            var msg = new StringBuilder("EF-1 intensity=").Append(RawIntensity(t) ?? "-");
            void Pair(string key, string path)
            {
                var max = Cap(t?.Get(path + ".MaxValue"), 24);
                var min = Cap(t?.Get(path + ".MinValue"), 24);
                if (max != null || min != null)
                    msg.Append(' ').Append(key).Append('=').Append(max ?? "-").Append('/').Append(min ?? "-");
            }
            foreach (var field in Complexity)
            {
                Pair("cx." + field.Key, Cx + field.Path);
                Pair("nested." + field.Key, NestedCx + field.Path);
            }
            foreach (var field in Comprehension) Pair("comp." + field.Key, Comp + field.Path);
            return Cap(msg.ToString(), 900).ReplaceLineEndings(" ");
        }

        /// <summary>The raw strings, capped (300 keys, 120 chars each), so the first PC check can see what FM answers.</summary>
        private static Dictionary<string, string> Raw(GameRecord root, GameRecord tactic)
        {
            var o = new Dictionary<string, string>();
            void Add(string prefix, GameRecord r)
            {
                if (r == null) return;
                foreach (var kv in r.Values)
                {
                    if (o.Count >= 300) return;
                    if (string.IsNullOrEmpty(kv.Value)) continue;
                    // DetailLog already holds EF-1 score pairs. Preserve the 300-key budget for the original PC checks.
                    if (r == tactic && (kv.Key.StartsWith(Cx, StringComparison.Ordinal) || kv.Key.StartsWith(NestedCx, StringComparison.Ordinal)
                        || kv.Key.StartsWith(Comp, StringComparison.Ordinal))) continue;
                    o[prefix + kv.Key] = kv.Value.Length > 120 ? kv.Value.Substring(0, 120) : kv.Value;
                }
            }
            Add("", root);
            var lists = new List<string>();
            for (int v = 0; v < Teams.Length; v++)
            {
                var team = root.Items(Teams[v]).FirstOrDefault();
                if (team == null) { lists.Add(Teams[v] + "=noteam"); continue; }
                var h = team.Items(Holders[v]).FirstOrDefault();
                Add(Holders[v] + ":", h); if (h != null) foreach (var m in h.Items(Men).Take(3)) Add(Holders[v] + ".men:", m);
                if (h != null && tactic == h) { Add("oop:", team.Items(Oop).FirstOrDefault()); for (int i = 0; i < 3; i++) Add("slot" + i + ":", team.Items(Slot + i).FirstOrDefault()); }
                lists.Add(Holders[v] + "=" + team.Items(Holders[v]).Count + "/" + (h?.Items(Men).Count ?? -1));
                foreach (var n in team.ListNotes) o["note." + Holders[v] + "." + n.Key] = n.Value.Length > 120 ? n.Value.Substring(0, 120) : n.Value;
            }
            o["_lists"] = string.Join(",", lists);
            return o;
        }
    }
}
