using System;
using System.IO;
using BepInEx.Configuration;
using BepInEx.Logging;

namespace SeasonReview
{
    /// <summary>
    /// hot-v1 (jacob 12-05 "매번 FM 껐다 킬 필요없게"): the door the loader uses. The loader (YagobiLoader, installed as
    /// SeasonRecapAI.dll) is the only BepInEx plugin; it reads this core from bytes into a load context of its own and
    /// calls these methods by name (no shared types, so any loader can host any core with the same <see cref="Api"/>).
    /// Swapping a core while FM27 runs = <see cref="SwapBlocker"/> is null → <see cref="Stop"/> on the old one →
    /// <see cref="Start"/> on the new one, all on the game's main thread, never in a match.
    /// </summary>
    public static class YagobiCore
    {
        /// <summary>The loader refuses a core whose Api it does not know.</summary>
        public const int Api = 1;

        public static string Version => Plugin.Version;

        private static SeasonReviewBehaviour _host;
        private static volatile bool _stopped;
        private static bool _failUpdate;

        internal static void CreateHost() => _host = new SeasonReviewBehaviour();

        /// <summary>Main thread. Null when started, else the error.</summary>
        public static string Start(object log, object config, string folder)
        {
            try
            {
                // PC check only: core\test-fail-start-<version>.txt makes this version refuse to start (rollback test).
                if (File.Exists(Path.Combine(folder, "core", "test-fail-start-" + Plugin.Version + ".txt"))) return "시험: 일부러 시작 실패";
                _failUpdate = File.Exists(Path.Combine(folder, "core", "test-fail-update-" + Plugin.Version + ".txt"));
                Plugin.Log = (ManualLogSource)log;
                Plugin.Config = (ConfigFile)config;
                Plugin.Folder = folder;
                Plugin.Load();
                return null;
            }
            catch (Exception e) { return e.GetType().Name + ": " + e.Message; }
        }

        /// <summary>Every frame, from the loader's component. Exceptions go to the loader (it counts them).</summary>
        public static void Update()
        {
            if (_stopped) return;
            if (_failUpdate) throw new InvalidOperationException("시험: 일부러 오류");   // PC check only (core\test-fail-update-<version>.txt)
            using var cost = InFmCost.BeginFrame();
            _host?.Update();
        }

        /// <summary>Null when this core may be swapped now; else why not, in a few words.</summary>
        public static string SwapBlocker()
        {
            if (_stopped) return null;
            try { return _host?.SwapBlocker(); }
            catch (Exception e) { return "확인 실패 " + e.Message; }
        }

        /// <summary>The dashboard server answers (or is switched off in the config): the loader's health check after a start.</summary>
        public static bool Healthy()
        {
            try { return LiveServer.Running || LiveServer.Waiting || Plugin.LiveEnabled == null || !Plugin.LiveEnabled.Value; }
            catch (Exception) { return false; }
        }

        /// <summary>
        /// Main thread. Ends everything this core runs: game bindings, the in-game panel, the dashboard server (its port
        /// is free afterwards), the hourly update check, log hooks. Work already handed to background tasks (a report
        /// being written) only finishes its file. Null when done, else what could not be undone.
        /// </summary>
        public static string Stop()
        {
            if (_stopped) return null;
            _stopped = true;
            InFmCost.Configure(null, false, false);
            string problem = null;
            try { Plugin.L?.LogInfo("Yagobi core " + Plugin.Version + ": stopping (hot swap)"); } catch (Exception) { }
            try { _host?.Shutdown(); } catch (Exception e) { problem = "host: " + e.Message; }
            _host = null;
            try { LiveServer.Stop(); } catch (Exception e) { problem = (problem == null ? "" : problem + "; ") + "server: " + e.Message; }
            try { UpdateNotice.Stop(); } catch (Exception) { }
            try { Plugin.Unhook(); } catch (Exception) { }
            try { KickWatch.Stop(); } catch (Exception) { }
            try { LiveHub.Release(); } catch (Exception) { }
            try { Diagnostics.Note("야고비 본체 " + Plugin.Version + " 멈춤 (FM 켠 채 업데이트)"); Diagnostics.Stop(); } catch (Exception) { }
            return problem;
        }
    }
}
