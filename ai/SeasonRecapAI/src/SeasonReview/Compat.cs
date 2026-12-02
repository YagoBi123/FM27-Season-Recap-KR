using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Text;

namespace SeasonReview
{
    /// <summary>
    /// FM patch safety (prepared for FM27 27.2.0, 2026-12).
    ///
    /// 1. Knows which FM build is running (game version, Unity version, GameAssembly.dll size and date, Steam build id)
    ///    and whether it changed since the last start (kept in BepInEx/config/SeasonRecap-compat.json).
    /// 2. At start, checks every game type, member, event id and binding name the mod's features rely on
    ///    (<see cref="Manifest"/>). A feature whose check fails is switched off with one clear log line; the rest keep running.
    /// 3. <see cref="Run"/> wraps each feature's per-frame work: a missing type or method (the error a game update gives)
    ///    switches that feature off at once, other errors after several in a row. Nothing reaches the game's update loop.
    /// 4. Yagobi shows "FM 업데이트 · 호환 모드" from /api/compat while the build is new or a feature is off.
    /// 5. Write features (anything that sends the game's own UI events) use <see cref="Event"/>, which looks the event id up
    ///    by name in the running game, so a renumbered event list can never make the mod send a different event.
    ///
    /// Everything here is read-only and never throws.
    /// </summary>
    internal static class Compat
    {
        // ---------- features ----------
        internal sealed class Feature
        {
            public string Key, Ko;
            public bool Writes;          // sends game events: off when any of its checks fails
            public bool Off;
            public string Reason;
            public int Errors;           // errors in a row in Run
            public readonly List<string> Missing = new();
            public int Checked;
        }

        private static readonly object Gate = new();
        private static readonly Dictionary<string, Feature> Features = new(StringComparer.Ordinal);

        /// <summary>Feature keys and their Korean names (as shown in Yagobi).</summary>
        private static readonly (string Key, string Ko, bool Writes)[] Known =
        {
            ("read", "게임 정보 읽기", false),
            ("match", "경기 중 실시간 읽기", false),
            ("pitch2d", "2D 경기 화면", false),
            ("highlight", "하이라이트 타이밍", false),
            ("subs", "야고비에서 교체", true),
            ("tweaks", "경기 중 전술 지시", true),
            ("pause", "경기 일시정지", true),
            ("training", "훈련 집중 바꾸기", true),
            ("continue", "야고비에서 진행", true),
            ("inbox", "받은 편지함", false),
            ("teamtalk", "팀 토크 보내기", true),
            ("tactics", "전술판 전술 바꾸기 (확인 중)", true),
            ("panel", "게임 안 결산 창", false),
            ("ystat", "Yagobi Stat 평점 파일", false),
        };

        private static Feature F(string key)
        {
            lock (Gate)
            {
                if (Features.TryGetValue(key, out var f)) return f;
                var k = Known.FirstOrDefault(x => x.Key == key);
                f = new Feature { Key = key, Ko = k.Ko ?? key, Writes = k.Writes };
                Features[key] = f;
                return f;
            }
        }

        /// <summary>False once the feature was switched off for this game build. Cheap; call it every frame.</summary>
        public static bool On(string feature)
        {
            lock (Gate) return !Features.TryGetValue(feature, out var f) || !f.Off;
        }

        public static void Disable(string feature, string reason)
        {
            var f = F(feature);
            lock (Gate)
            {
                if (f.Off) return;
                f.Off = true; f.Reason = reason;
                _stamp++;
            }
            try { Plugin.L?.LogWarning($"[호환] '{f.Ko}' ({feature}) 기능을 껐어요: {reason}. 게임은 그대로 돌아가고 다른 기능은 계속 써요. FM {GameVersion} / 빌드 {BuildKey}"); } catch (Exception) { }
        }

        /// <summary>Runs one feature's work for this frame. A missing game type/method switches the feature off at once;
        /// other errors after 8 in a row. Returns false when the feature is off or failed. Never throws.</summary>
        public static bool Run(string feature, Action work)
        {
            if (!On(feature)) return false;
            try
            {
                work();
                var f = F(feature);
                if (f.Errors != 0) f.Errors = 0;
                return true;
            }
            catch (Exception e)
            {
                var root = e is TargetInvocationException { InnerException: not null } t ? t.InnerException : e;
                if (IsMissing(root)) Disable(feature, "게임에서 사라진 부분: " + Short(root));
                else
                {
                    var f = F(feature);
                    int n = ++f.Errors;
                    if (n == 1) try { Plugin.L?.LogWarning($"[호환] {feature}: {root.GetType().Name}: {root.Message}"); } catch (Exception) { }
                    if (n >= 8) Disable(feature, "계속 오류: " + Short(root));
                }
                return false;
            }
        }

        /// <summary>The errors .NET gives when code built against the old game meets the new one.</summary>
        public static bool IsMissing(Exception e)
        {
            if (e is MissingMemberException || e is TypeLoadException || e is EntryPointNotFoundException || e is BadImageFormatException) return true;
            if (e is TypeInitializationException && (e.InnerException is TypeLoadException || e.InnerException is MissingMemberException)) return true;
            return false;
        }

        private static string Short(Exception e)
        {
            string m = e.GetType().Name + " " + (e.Message ?? "");
            return m.Length > 180 ? m.Substring(0, 180) : m;
        }

        // ---------- game events by name ----------
        private static readonly Dictionary<string, FM.GamePlugin.InteropEventIDs> Events = new(StringComparer.Ordinal);

        /// <summary>The running game's id for one of its UI events, looked up by name (never the number the mod was
        /// built with). Throws MissingMemberException when the game no longer has it, which <see cref="Run"/> turns into
        /// "this feature is off" instead of sending a wrong event.</summary>
        public static FM.GamePlugin.InteropEventIDs Event(string name)
        {
            lock (Gate) if (Events.TryGetValue(name, out var id)) return id;
            var type = typeof(FM.GamePlugin.InteropEventIDs);
            if (!Enum.IsDefined(type, name) && Enum.GetNames(type).All(n => n != name))
                throw new MissingMemberException("FM.GamePlugin.InteropEventIDs", name);
            var value = (FM.GamePlugin.InteropEventIDs)Enum.Parse(type, name);
            lock (Gate) Events[name] = value;
            return value;
        }

        // ---------- what each feature needs (checked once at start) ----------
        // T: a type by full name (nested types with '+'); M: "Type::Member" (method, property or field);
        // E: an InteropEventIDs name; B: "BindableType::PropertyName" (a name the game's binding system declares).
        // Names only: nothing is read from the game, no hidden attribute is touched.
        private static readonly (string Feature, string Kind, string Name)[] Manifest =
        {
            ("read", "T", "FM.UI.GameReference"),
            ("read", "T", "SI.Bindable.Bindings"),
            ("read", "B", "FM.UI.ClubReference::Name"),
            ("read", "B", "FM.UI.TeamReference::NextFixture"),
            ("read", "B", "FM.UI.TeamReference::LastFixture"),
            ("match", "T", "FM.UI.MatchReference"),
            ("match", "B", "FM.UI.MatchReference::MatchHomeScore"),
            ("match", "B", "FM.UI.MatchReference::MatchAwayScore"),
            ("match", "B", "FM.UI.MatchReference::MatchHighlightVisibility"),
            ("match", "B", "FM.UI.MatchReference::MatchIsInReplay"),
            ("match", "B", "FM.UI.MatchReference::IncidentsHomeTeam"),
            ("match", "B", "FM.UI.MatchReference::IncidentsAwayTeam"),
            ("pitch2d", "T", "FM.Match.Simulation.Match2DSimulation"),
            ("pitch2d", "M", "FM.Match.Simulation.Match2DSimulation::m_data"),
            ("pitch2d", "M", "FM.Match.Simulation.Match2DSimulation::m_match2DEngineData"),
            ("pitch2d", "M", "FM.Match.Simulation.Match2DSimulation::IsReverse"),
            ("pitch2d", "M", "FM.Match.Simulation.Match2DSimulation::TeamKickingUpfield"),
            ("pitch2d", "T", "FM.UI.MatchSimulation.PlayerEntityData"),
            ("pitch2d", "T", "FM.UI.MatchSimulation.MatchEntityData"),
            ("pitch2d", "T", "FM.Match.MatchPlaybackController"),
            ("highlight", "T", "FM.Match.Match"),
            ("subs", "T", "FM.GamePlugin.EventToPlugin"),
            ("subs", "E", "EventFmxMakingTacticalChanges"),
            ("subs", "E", "EventFmxSwapPlayers"),
            ("subs", "E", "EventFmxConfirmTacticalChanges"),
            ("subs", "T", "FM.UI.MatchTacticReference"),
            ("tweaks", "T", "FM.UI.ToggleTacticalTweakEvent"),
            ("tweaks", "M", "FM.UI.ToggleTacticalTweakEvent::Tweak"),
            ("tweaks", "M", "FM.UI.ToggleTacticalTweakEvent::TurnOff"),
            ("tweaks", "M", "FM.UI.ToggleTacticalTweakEvent::TargetPlayer"),
            ("tweaks", "T", "FM.UI.MatchTacticReference"),
            ("tweaks", "E", "EventFmxSetTacticSlot"),
            ("tweaks", "T", "FM.UI.TacticalTweakAxis"),
            ("pause", "T", "FM.Match.MatchTogglePlayPauseEvent"),
            ("training", "T", "FM.GamePlugin.EventToPlugin"),
            ("training", "E", "EventFmxPlayerTrainingFocusChanged"),
            // v5.19 전술판 (probe only, nothing sends these yet): FM's own events for the match tactics screen —
            // tactic slot switch, formation, role/duty, team and player instructions, captain. The payloads come
            // from a spy capture before any write is wired; this list says which of them the running build has.
            ("tactics", "E", "EventFmxApplyTactic"),
            ("tactics", "E", "EventFmxConfirmedTactic"),
            ("tactics", "E", "EventFmxSetPresetTactic"),
            ("tactics", "E", "EventFmxChangeFormation"),
            ("tactics", "E", "EventFmxSelectRole"),
            ("tactics", "E", "EventFmxQuickPickRolesIP"),
            ("tactics", "E", "EventFmxQuickPickRolesOOP"),
            ("tactics", "E", "EventFmxQuickChangeTacticInstructionIncrement"),
            ("tactics", "E", "EventFmxQuickChangeTacticInstructionDecrement"),
            ("tactics", "E", "EventFmxQuickChangePlayerInstructionIncrement"),
            ("tactics", "E", "EventFmxQuickChangePlayerInstructionDecrement"),
            ("tactics", "E", "EventFmxRevertPlayerInstructions"),
            ("tactics", "E", "EventFmxCaptainQuickPick"),
            ("tactics", "E", "EventFmxModifyPendingTacticalChanges"),
            ("tactics", "T", "FM.UI.QuickChangeTacticInstructionEvent"),
            ("tactics", "T", "FM.UI.TacticTeamSelectionDropdownEvent"),
            ("tactics", "T", "FM.UI.TacticsPitchPositionEvent"),
            ("tactics", "T", "FM.UI.TacticRoleMenuShowEvent"),
            ("continue", "T", "FM.UI.ContinueManagerModule"),
            ("continue", "M", "FM.UI.ContinueManagerModule::ProcessCurrentContinueFlowState"),
            ("continue", "M", "FM.UI.ContinueManagerModule::ContinueGame"),
            ("continue", "T", "FM.UI.ContinueManagerModule+TimerType"),
            ("continue", "T", "FM.UI.ContinueGameEvent"),
            ("continue", "B", "FM.UI.GameReference::GameProcessing"),
            ("continue", "B", "FM.UI.GameReference::CurrentGameDate"),
        };

        /// <summary>Extra needs registered by a feature's own file (e.g. the team talk), checked with the rest.</summary>
        public static void Need(string feature, string kind, string name)
        {
            lock (Gate) Extra.Add((feature, kind, name));
        }
        private static readonly List<(string, string, string)> Extra = new();

        // ---------- the game build ----------
        public static string GameVersion = "?", UnityVersion = "?", BuildKey = "?", SteamBuild = "", PreviousVersion, PreviousKey;
        public static bool BuildChanged, Checked;
        private static int _stamp;
        private static string _checkedAt;
        private static readonly List<string> Notes = new();

        private static string StatePath() => Path.Combine(BepInEx.Paths.ConfigPath, "SeasonRecap-compat.json");

        /// <summary>Called once from Plugin.Load: reads the build and compares it with the last start.</summary>
        public static void Start()
        {
            try { GameVersion = UnityEngine.Application.version ?? "?"; } catch (Exception) { }
            try { UnityVersion = UnityEngine.Application.unityVersion ?? "?"; } catch (Exception) { }
            try
            {
                var asm = new FileInfo(Path.Combine(BepInEx.Paths.GameRootPath, "GameAssembly.dll"));
                if (asm.Exists) BuildKey = asm.Length.ToString(CultureInfo.InvariantCulture) + "-" + asm.LastWriteTimeUtc.ToString("yyyyMMddHHmm", CultureInfo.InvariantCulture);
            }
            catch (Exception) { }
            try { SteamBuild = ReadSteamBuild(); } catch (Exception) { }
            try
            {
                var path = StatePath();
                if (File.Exists(path))
                {
                    var text = File.ReadAllText(path);
                    PreviousKey = Field(text, "key");
                    PreviousVersion = Field(text, "version");
                }
                BuildChanged = PreviousKey != null && PreviousKey != BuildKey;
                Save();
            }
            catch (Exception) { }
            try
            {
                Plugin.L?.LogInfo($"[호환] FM {GameVersion} · Unity {UnityVersion} · GameAssembly {BuildKey}" + (SteamBuild.Length > 0 ? " · Steam 빌드 " + SteamBuild : "")
                    + (BuildChanged ? $" — FM이 업데이트됐어요 (전: {PreviousVersion} / {PreviousKey}). 호환 모드로 확인해요." : PreviousKey == null ? " (처음 기록)" : " (지난번과 같은 빌드)"));
            }
            catch (Exception) { }
        }

        /// <summary>Steam's build id from steamapps/appmanifest_*.acf of the folder FM runs from (empty when not a Steam install).</summary>
        private static string ReadSteamBuild()
        {
            var root = new DirectoryInfo(BepInEx.Paths.GameRootPath);
            var steamapps = root.Parent?.Parent;
            if (steamapps == null || !steamapps.Exists) return "";
            foreach (var acf in steamapps.GetFiles("appmanifest_*.acf"))
            {
                string text;
                try { text = File.ReadAllText(acf.FullName); } catch (Exception) { continue; }
                if (text.IndexOf("\"" + root.Name + "\"", StringComparison.OrdinalIgnoreCase) < 0) continue;
                var m = System.Text.RegularExpressions.Regex.Match(text, "\"buildid\"\\s+\"(\\d+)\"");
                if (m.Success) return m.Groups[1].Value;
            }
            return "";
        }

        private static void Save()
        {
            var sb = new StringBuilder("{");
            sb.Append("\"key\":").Append(Json(BuildKey)).Append(",\"version\":").Append(Json(GameVersion))
              .Append(",\"unity\":").Append(Json(UnityVersion)).Append(",\"steam\":").Append(Json(SteamBuild))
              .Append(",\"seen\":").Append(Json(DateTime.UtcNow.ToString("u", CultureInfo.InvariantCulture)));
            if (BuildChanged) sb.Append(",\"previousKey\":").Append(Json(PreviousKey)).Append(",\"previousVersion\":").Append(Json(PreviousVersion));
            sb.Append('}');
            File.WriteAllText(StatePath(), sb.ToString());
        }

        private static string Field(string json, string name)
        {
            var m = System.Text.RegularExpressions.Regex.Match(json, "\"" + name + "\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"");
            return m.Success ? m.Groups[1].Value.Replace("\\\"", "\"").Replace("\\\\", "\\") : null;
        }

        // ---------- the check ----------
        /// <summary>Checks the manifest against the running game. Called once the game's binding system is up (the first
        /// game read), and again from the patch-day script's flag. Writes BepInEx/SeasonReview/compat-report.txt.</summary>
        public static void Check()
        {
            var lines = new List<string>();
            List<(string Feature, string Kind, string Name)> all;
            lock (Gate) all = Manifest.Concat(Extra).ToList();
            int ok = 0, bad = 0;
            foreach (var (feature, kind, name) in all)
            {
                var f = F(feature);
                string why = null;
                try { why = CheckOne(kind, name); }
                catch (Exception e) { why = "검사 오류 " + Short(e); }
                f.Checked++;
                if (why == null) { ok++; lines.Add("OK    " + feature + "  " + kind + " " + name); continue; }
                bad++;
                lock (Gate) f.Missing.Add(name + " (" + why + ")");
                lines.Add("FAIL  " + feature + "  " + kind + " " + name + "  → " + why);
            }
            // A write feature with any failed check is switched off; a read feature only when its type is gone.
            foreach (var f in Features.Values.ToList())
            {
                if (f.Missing.Count == 0) continue;
                bool typeGone = all.Any(x => x.Feature == f.Key && x.Kind == "T" && f.Missing.Any(m => m.StartsWith(x.Name + " (", StringComparison.Ordinal)));
                if (!BuildChanged) { lines.Add("NOTE  " + f.Key + ": 같은 FM 빌드라 끄지 않고 기록만 (목록 점검용)"); continue; }
                if (f.Writes || typeGone) Disable(f.Key, "새 FM에서 확인 안 됨: " + string.Join(", ", f.Missing.Take(3)));
            }
            // Event numbers the mod was built with vs the running game's (only matters for code not using Event()).
            foreach (var (name, built) in BuiltEventIds())
            {
                try
                {
                    var now = (int)Event(name);
                    if (now != built) lines.Add($"NOTE  event {name}: 빌드 때 {built}, 지금 게임 {now} (이름으로 찾아서 안전)");
                }
                catch (Exception) { }
            }
            _checkedAt = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture);
            Checked = true;
            lock (Gate) _stamp++;
            try
            {
                var dir = Path.Combine(BepInEx.Paths.BepInExRootPath, "SeasonReview");
                Directory.CreateDirectory(dir);
                var head = $"야고비 호환 검사 {_checkedAt}\nFM {GameVersion} · Unity {UnityVersion} · GameAssembly {BuildKey} · Steam {SteamBuild}\n"
                    + (BuildChanged ? $"FM 업데이트 감지: 전 {PreviousVersion} / {PreviousKey}\n" : "")
                    + $"모드 {Plugin.Version} · 확인 {ok} · 실패 {bad}\n"
                    + string.Join("\n", Features.Values.Where(x => x.Off).Select(x => "꺼짐  " + x.Key + " (" + x.Ko + "): " + x.Reason)) + "\n\n";
                File.WriteAllText(Path.Combine(dir, "compat-report.txt"), head + string.Join("\n", lines) + "\n");
            }
            catch (Exception) { }
            try { Plugin.L?.LogInfo($"[호환] 검사 끝: 확인 {ok}, 실패 {bad}" + (bad > 0 ? " → BepInEx\\SeasonReview\\compat-report.txt" : "")); } catch (Exception) { }
        }

        private static IEnumerable<(string, int)> BuiltEventIds()
        {
            // These are the numbers compiled into this DLL (constants), for the report only.
            yield return ("EventFmxMakingTacticalChanges", (int)FM.GamePlugin.InteropEventIDs.EventFmxMakingTacticalChanges);
            yield return ("EventFmxSwapPlayers", (int)FM.GamePlugin.InteropEventIDs.EventFmxSwapPlayers);
            yield return ("EventFmxConfirmTacticalChanges", (int)FM.GamePlugin.InteropEventIDs.EventFmxConfirmTacticalChanges);
            yield return ("EventFmxPlayerTrainingFocusChanged", (int)FM.GamePlugin.InteropEventIDs.EventFmxPlayerTrainingFocusChanged);
        }

        private static string CheckOne(string kind, string name)
        {
            switch (kind)
            {
                case "T": return FindType(name) != null ? null : "타입 없음";
                case "E":
                    try { Event(name); return null; } catch (MissingMemberException) { return "이벤트 이름 없음"; }
                case "M":
                {
                    int sep = name.IndexOf("::", StringComparison.Ordinal);
                    var type = FindType(name.Substring(0, sep));
                    if (type == null) return "타입 없음";
                    var member = name.Substring(sep + 2);
                    const BindingFlags all = BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance | BindingFlags.Static | BindingFlags.FlattenHierarchy;
                    return type.GetMember(member, all).Length > 0 ? null : "멤버 없음";
                }
                case "B":
                {
                    int sep = name.IndexOf("::", StringComparison.Ordinal);
                    var names = GameBindings.PropertyNames(name.Substring(0, sep));
                    if (names == null) return null; // the binding list is not up yet: no verdict
                    return names.Contains(name.Substring(sep + 2)) ? null : "바인딩 이름 없음";
                }
            }
            return "모르는 검사";
        }

        private static readonly Dictionary<string, Type> Types = new(StringComparer.Ordinal);
        public static Type FindType(string fullName)
        {
            lock (Gate) if (Types.TryGetValue(fullName, out var cached)) return cached;
            Type found = null;
            foreach (var asm in AppDomain.CurrentDomain.GetAssemblies())
            {
                try { found = asm.GetType(fullName, false); } catch (Exception) { }
                if (found != null) break;
            }
            lock (Gate) Types[fullName] = found;
            return found;
        }

        // ---------- for Yagobi ----------
        /// <summary>Short field for /api/version: present only while there is something to show.</summary>
        public static string VersionField()
        {
            bool off; lock (Gate) off = Features.Values.Any(f => f.Off);
            bool ys = YStat.Overwritten;
            if (!BuildChanged && !off && !ys) return "";
            return ",\"compat\":" + (_stamp * 2 + (ys ? 1 : 0)).ToString(CultureInfo.InvariantCulture);
        }

        /// <summary>/api/compat</summary>
        public static string Json()
        {
            var sb = new StringBuilder("{");
            sb.Append("\"game\":").Append(Json(GameVersion)).Append(",\"unity\":").Append(Json(UnityVersion))
              .Append(",\"build\":").Append(Json(BuildKey)).Append(",\"steam\":").Append(Json(SteamBuild))
              .Append(",\"changed\":").Append(BuildChanged ? "true" : "false")
              .Append(",\"previous\":").Append(Json(PreviousVersion))
              .Append(",\"checked\":").Append(Checked ? "true" : "false")
              .Append(",\"checkedAt\":").Append(Json(_checkedAt))
              .Append(",\"mod\":").Append(Json(Plugin.Version))
              .Append(",\"off\":[");
            List<Feature> off; lock (Gate) off = Features.Values.Where(f => f.Off).ToList();
            for (int i = 0; i < off.Count; i++)
            {
                if (i > 0) sb.Append(',');
                sb.Append("{\"key\":").Append(Json(off[i].Key)).Append(",\"ko\":").Append(Json(off[i].Ko)).Append(",\"why\":").Append(Json(off[i].Reason)).Append('}');
            }
            sb.Append("],\"ystat\":").Append(YStat.Json());
            return sb.Append('}').ToString();
        }

        internal static string Json(string s)
        {
            if (s == null) return "null";
            var sb = new StringBuilder("\"");
            foreach (char c in s)
            {
                if (c == '"' || c == '\\') sb.Append('\\').Append(c);
                else if (c < ' ') sb.Append(' ');
                else sb.Append(c);
            }
            return sb.Append('"').ToString();
        }
    }

    /// <summary>
    /// Yagobi Stat guard: the game's simatch.fmf (the match rating formula) is replaced by Yagobi Stat, and a Steam update
    /// puts FM's own file back. This looks (once, in the background) at which file is there now, so Yagobi can say
    /// "FM 업데이트로 Yagobi Stat이 꺼졌어요" and offer to put it back, and the 평점 해설 does not claim a formula the game no
    /// longer uses. Read only.
    /// </summary>
    internal static class YStat
    {
        // Known files (SHA-256). Stock = FM27 as of 2026-11-25 (27.1). Presets: Yagobi Stat 1.2 for that file.
        private static readonly Dictionary<string, string> Known = new(StringComparer.OrdinalIgnoreCase)
        {
            ["6FC7B8A856B08D485D90A4287340A02324E39921415D38D3A1C38D80AE05C745"] = "stock",
            ["7142794EE94749511AE09613896F0A267649DB1B8DEDB59916D129D8EB1CA337"] = "base",
            ["23568A86B157E9C5E122F845C2747B2E07D909EEAD98BFB17636233758432317"] = "salty",
            ["869174E4D1A1963784EDC14205765E891CED9F0A0B811FBA948DA1A9A4EAB654"] = "generous",
            ["8C4F5A517098D6AB96D96CB3805F1682EBB428EE4801BC9178D1F9FADAADC744"] = "oldmod",
        };

        private static volatile string _sha, _kind = "unknown", _backupKind;
        private static long _size;
        private static DateTime _time;
        private static volatile bool _started;

        public static void Start()
        {
            if (_started) return;
            _started = true;
            System.Threading.ThreadPool.QueueUserWorkItem(_ =>
            {
                try
                {
                    var data = Path.Combine(BepInEx.Paths.GameRootPath, "shared", "data");
                    var file = new FileInfo(Path.Combine(data, "simatch.fmf"));
                    if (!file.Exists) { _kind = "missing"; return; }
                    _size = file.Length; _time = file.LastWriteTimeUtc;
                    _sha = Sha(file.FullName);
                    _kind = Known.TryGetValue(_sha, out var k) ? k : "other";
                    // The Yagobi Stat tool keeps the original next to it: tells "Yagobi Stat was on before" apart.
                    var backup = Path.Combine(data, "simatch.fmf.yagobistat-backup");
                    if (File.Exists(backup)) { var b = Sha(backup); _backupKind = Known.TryGetValue(b, out var bk) ? bk : "other"; }
                    Plugin.L?.LogInfo($"[호환] simatch.fmf: {_kind} ({_sha.Substring(0, 12)}…)" + (_backupKind != null ? " · Yagobi Stat 백업 있음" : ""));
                }
                catch (Exception e) { _kind = "error"; try { Plugin.L?.LogInfo("[호환] simatch.fmf 확인 못 함: " + e.Message); } catch (Exception) { } }
            });
        }

        private static string Sha(string path)
        {
            using var sha = System.Security.Cryptography.SHA256.Create();
            using var s = File.OpenRead(path);
            return string.Concat(sha.ComputeHash(s).Select(b => b.ToString("X2", CultureInfo.InvariantCulture)));
        }

        /// <summary>Yagobi Stat was put on this PC (its backup is there) but the game has FM's own file again
        /// (or a new FM file): a Steam update replaced it.</summary>
        public static bool Overwritten => _backupKind != null && (_kind == "stock" || _kind == "other");

        /// <summary>kind: stock | base | salty | generous | oldmod | other (a new FM file or another mod) | missing | unknown.
        /// backup: true when the Yagobi Stat tool's backup exists (Yagobi Stat was installed on this PC).</summary>
        public static string Json() =>
            "{\"kind\":" + Compat.Json(_kind) + ",\"sha\":" + Compat.Json(_sha) + ",\"backup\":" + (_backupKind != null ? "true" : "false")
            + ",\"size\":" + _size.ToString(CultureInfo.InvariantCulture)
            + ",\"time\":" + Compat.Json(_time == default ? null : _time.ToString("u", CultureInfo.InvariantCulture)) + "}";
    }
}
