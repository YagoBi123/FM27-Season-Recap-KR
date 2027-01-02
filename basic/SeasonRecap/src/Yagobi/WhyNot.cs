using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Yagobi
{
    /// <summary>why-v1 (jacob 12-28 10:16 "1,4,5,6 ㄱ", 시안 4 안 될 때 이유 알려주기): what this PC can say about why nothing shows.
    /// The page (live/mod-whynot.js, also built into the waiting screen) asks "why:get" while it has no answer from the mod, and picks the one
    /// cause and the one button. Everything here only looks; a file changes only on a press: "why:oldoff" renames an old copy of the mod to
    /// .dll.off (never deletes; "why:oldon" puts the same files back), "why:modon" turns our own switched-off mod on, "why:reinstall" opens
    /// the 설치·관리 program.</summary>
    internal sealed partial class MainForm
    {
        private bool _whyBusy;
        private readonly List<KeyValuePair<string, string>> _whyOff = new List<KeyValuePair<string, string>>();   // (now, before)

        private bool WhyMessage(string message)
        {
            if (message == null || !message.StartsWith("why:", StringComparison.Ordinal)) return false;
            switch (message)
            {
                case "why:get": WhyAsk(); break;
                case "why:code": WhyRun(WhyScript()); WhyAsk(); break;   // the dashboard's first question
                case "why:oldoff": WhyFiles("oldoff"); break;
                case "why:oldon": WhyFiles("oldon"); break;
                case "why:modon": WhyFiles("modon"); break;
                case "why:updoff": WhyFiles("updoff"); break;
                case "why:reinstall": WhyReinstall(); break;
                case "why:show":
                    try { if (_overlay != null && !_overlay.IsDisposed && _overlay.UserHidden) _overlay.ToggleUserHidden(); } catch (Exception) { }
                    WhyHidden(); WhyAsk();
                    break;
            }
            return true;
        }

        private void WhyRun(string script)
        {
            try { if (!IsDisposed && _web != null && _web.CoreWebView2 != null) _web.CoreWebView2.ExecuteScriptAsync(script); } catch (Exception) { }
        }

        /// <summary>Ctrl+Shift+H was pressed: the top line says the panels are put away.</summary>
        private void WhyHidden()
        {
            bool hid = false; try { hid = _overlay != null && !_overlay.IsDisposed && _overlay.UserHidden; } catch (Exception) { }
            WhyRun("if(window.yWhyHid)yWhyHid(" + (hid ? "true" : "false") + ");");
        }

        private async void WhyAsk()
        {
            if (_whyBusy) return;
            _whyBusy = true;
            try
            {
                bool hid = false; try { hid = _overlay != null && !_overlay.IsDisposed && _overlay.UserHidden; } catch (Exception) { }
                bool undo = _whyOff.Count > 0, ovr = _overlay != null;
                string json = await Task.Run(() => WhyJson(hid, undo, ovr));
                WhyRun("if(window.yWhy)yWhy(" + json + ");");
            }
            catch (Exception e) { YLog.Write("[알림] 연결 이유 확인 실패: " + e.Message); }
            finally { _whyBusy = false; }
        }

        private static string WhyJson(bool hid, bool undo, bool ovr)
        {
            DateTime? start; bool fm = WhyFm(out start);
            string game = Updater.GameDir(), mod = "nogame", log = "none", upd = ""; var old = new List<string>(); bool loader = false;
            if (game != null)
            {
                string own = WhyOwn(game, false), off = own == null ? WhyOwn(game, true) : null;
                mod = own != null ? "ok" : off != null ? "off" : "missing";
                upd = WhyUpd(game, own);
                foreach (string f in WhyOld(game, own)) old.Add(f.Substring(WhyPlugins(game).Length).TrimStart('\\', '/'));
                try { string core = Path.Combine(game, "BepInEx", "core"); loader = Directory.Exists(core) && Directory.EnumerateFiles(core, "BepInEx*.dll").Any(); } catch (Exception) { loader = true; }
                try
                {
                    var l = new FileInfo(Path.Combine(game, "BepInEx", "LogOutput.log"));
                    if (l.Exists) log = start == null || l.LastWriteTime >= start.Value.AddSeconds(-10) ? "now" : "old";   // the loader writes its log anew at every start of the game
                }
                catch (Exception) { log = "now"; }
            }
            var b = new StringBuilder("{");
            b.Append("fm:").Append(fm ? "true" : "false").Append(",sec:").Append(start == null ? "-1" : ((long)Math.Max(0, (DateTime.Now - start.Value).TotalSeconds)).ToString(System.Globalization.CultureInfo.InvariantCulture))
             .Append(",mod:'").Append(mod).Append("',upd:'").Append(upd).Append("',loader:").Append(loader ? "true" : "false").Append(",log:'").Append(log)
             .Append("',old:[").Append(string.Join(",", old.Take(4).Concat(old.Count > 4 ? new[] { "외 " + (old.Count - 4) + "개" } : new string[0]).Select(x => "'" + Js(x) + "'"))).Append("],undo:").Append(undo ? "true" : "false")
             .Append(",hid:").Append(hid ? "true" : "false").Append(",ov:").Append(ovr ? "true" : "false").Append(",fs:").Append(FmFullscreenMode().ToString(System.Globalization.CultureInfo.InvariantCulture)).Append('}');
            return b.ToString();
        }

        /// <summary>FM27 is running, and since when (null when Windows does not tell).</summary>
        private static bool WhyFm(out DateTime? start)
        {
            start = null; if (!AutoUpdate.GameRunning()) return false;
            foreach (var name in new[] { "fm", "FM27" })
                foreach (var p in Process.GetProcessesByName(name))
                    using (p) { try { var t = p.StartTime; if (start == null || t > start) start = t; } catch (Exception) { } }
            return true;
        }

        private static string WhyPlugins(string game) { return Path.Combine(game, "BepInEx", "plugins"); }

        /// <summary>Our own plugin file (AI edition first, as everywhere), or its switched-off copy.</summary>
        private static string WhyOwn(string game, bool off)
        {
            foreach (var ed in new[] { "SeasonRecapAI", "SeasonRecapKR" })
            {
                string f = Path.Combine(WhyPlugins(game), ed, ed + ".dll") + (off ? ".off" : "");
                if (File.Exists(f)) return f;
            }
            return null;
        }

        private static string WhyUpdCfg(string game) { return Path.Combine(game, "BepInEx", "config", "fm27.seasonrecap.updater.cfg"); }
        private static readonly System.Text.RegularExpressions.Regex WhyUpdLine = new System.Text.RegularExpressions.Regex(@"^([ \t]*Enabled[ \t]*=[ \t]*)true[ \t]*\r?$", System.Text.RegularExpressions.RegexOptions.Multiline | System.Text.RegularExpressions.RegexOptions.IgnoreCase);

        /// <summary>upd-warn-v1 (issues 366, 370, 380, 396): another mod ("MOTTA Season Recap KR", its "Season Recap Updater") puts its own 2.0.0 back into
        /// plugins\SeasonRecapKR at every start of FM27, over our basic edition. Two signs together, both seen in the reporter's files: the plugin there is
        /// not our loader, and that updater's setting file says Enabled = true ("on") or was switched off by us ("off": reinstalling is what is left).
        /// With our loader in place nothing is said: FM27 is only starting, or that setting is a leftover. The AI edition lives in another folder. Only looks.</summary>
        private static string WhyUpd(string game, string own)
        {
            try
            {
                if (own == null || own.IndexOf("SeasonRecapAI", StringComparison.OrdinalIgnoreCase) >= 0) return "";
                string cfg = WhyUpdCfg(game); var fi = new FileInfo(cfg);
                if (!fi.Exists || fi.Length > 200000 || FileVersionInfo.GetVersionInfo(own).ProductName == "YagobiLoader") return "";
                return WhyUpdLine.IsMatch(File.ReadAllText(cfg)) ? "on" : File.Exists(cfg + ".yagobi-before") ? "off" : "";
            }
            catch (Exception) { return ""; }
        }

        /// <summary>Other copies of this mod that are switched on. The same rule as the mod's own check (Plugin.OtherCopies) and install.ps1.</summary>
        private static List<string> WhyOld(string game, string own)
        {
            var found = new List<string>(); if (own == null) return found;
            try
            {
                foreach (string f in Directory.GetFiles(WhyPlugins(game), "*.dll", SearchOption.AllDirectories))
                {
                    if (!f.EndsWith(".dll", StringComparison.OrdinalIgnoreCase) || string.Equals(Path.GetFullPath(f), Path.GetFullPath(own), StringComparison.OrdinalIgnoreCase)) continue;
                    string name = Path.GetFileNameWithoutExtension(f), product = "";
                    try { var vi = FileVersionInfo.GetVersionInfo(f); product = (vi.ProductName ?? "") + " " + (vi.FileDescription ?? ""); } catch (Exception) { }
                    if (name.StartsWith("SeasonRecap", StringComparison.OrdinalIgnoreCase) || name.StartsWith("SeasonReview", StringComparison.OrdinalIgnoreCase)
                        || product.IndexOf("Season Recap", StringComparison.OrdinalIgnoreCase) >= 0 || product.IndexOf("SeasonReview", StringComparison.OrdinalIgnoreCase) >= 0) found.Add(f);
                }
            }
            catch (Exception) { }
            return found;
        }

        /// <summary>A press on the button: only renames (.dll ↔ .dll.off), which Windows allows while FM27 has the file loaded. It counts from FM27's next start.</summary>
        private void WhyFiles(string what)
        {
            int n = 0; string error = "";
            try
            {
                string game = Updater.GameDir();
                if (game == null) error = "nogame";
                else if (what == "oldoff")
                    foreach (string f in WhyOld(game, WhyOwn(game, false)))
                    {
                        string to = f + ".off"; for (int i = 2; File.Exists(to) && i < 20; i++) to = f + "." + i + ".off";
                        File.Move(f, to); _whyOff.Add(new KeyValuePair<string, string>(to, f)); n++;
                    }
                else if (what == "oldon")
                {
                    foreach (var k in _whyOff) if (File.Exists(k.Key) && !File.Exists(k.Value)) { File.Move(k.Key, k.Value); n++; }
                    _whyOff.Clear();
                }
                else if (what == "updoff")
                {
                    // One word in the other mod's setting file (true -> false), the file as it was is kept beside it. Nothing is deleted or moved.
                    string cfg = WhyUpdCfg(game), text = File.ReadAllText(cfg), keep = cfg + ".yagobi-before";
                    if (WhyUpdLine.IsMatch(text))
                    {
                        if (!File.Exists(keep)) File.Copy(cfg, keep);
                        File.WriteAllText(cfg, WhyUpdLine.Replace(text, m => m.Groups[1].Value + "false" + (m.Value.EndsWith("\r") ? "\r" : "")), new UTF8Encoding(false));
                        n++;
                    }
                }
                else
                {
                    string off = WhyOwn(game, false) == null ? WhyOwn(game, true) : null;
                    if (off != null) { File.Move(off, off.Substring(0, off.Length - 4)); n++; }
                }
                YLog.Write("[이유] " + what + ": 파일 " + n + (what == "updoff" ? "개, 다른 모드의 자동 업데이트 설정을 끔 (원래 파일은 .yagobi-before로 둠)" : "개 이름만 바꿈 (지운 것 없음)"));
            }
            catch (Exception e) { error = e is UnauthorizedAccessException ? "denied" : "fail"; YLog.Write("[알림] " + what + " 실패: " + e.Message); }
            WhyRun("if(window.yWhyDone)yWhyDone('" + what + "'," + n + ",'" + error + "');");
            WhyAsk();
        }

        private void WhyReinstall()
        {
            string answer = "page";
            try
            {
                string manager = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Yagobi", "Yagobi-Setup.exe"), game = Updater.GameDir(), edition = null;
                if (game != null) foreach (var ed in new[] { "SeasonRecapAI", "SeasonRecapKR" }) if (edition == null && Directory.Exists(Path.Combine(WhyPlugins(game), ed))) edition = ed == "SeasonRecapAI" ? "ai" : "basic";
                if (File.Exists(manager))
                {
                    // It asks to close FM27 by itself when FM27 is on.
                    Process.Start(new ProcessStartInfo(manager, edition != null ? "--install --edition " + edition + " --action \"다시 설치\"" : "") { UseShellExecute = true, WorkingDirectory = Path.GetTempPath() });
                    answer = "manager";
                }
                else OpenOutside(Updater.ReleasePage);
                YLog.Write("[이유] 모드 다시 설치: " + (answer == "manager" ? "설치·관리를 엶" : "내려받는 곳을 엶"));
            }
            catch (Exception e) { answer = "fail"; YLog.Write("[알림] 다시 설치 열기 실패: " + e.Message); }
            WhyRun("if(window.yWhyDone)yWhyDone('reinstall'," + (answer == "fail" ? "0" : "1") + ",'" + answer + "');");
        }

        /// <summary>live/mod-whynot.js as built into this program: the mod cannot hand it out while it does not answer.</summary>
        private static string WhyScript()
        {
            try { using (var r = new StreamReader(typeof(MainForm).Assembly.GetManifestResourceStream("why.js"), Encoding.UTF8)) return r.ReadToEnd(); }
            catch (Exception) { return ""; }
        }

        /// <summary>The waiting screen carries the same script as the dashboard, so both say the same.</summary>
        private static string WaitingHtml() { return WaitingPage.Replace("/*why*/", WhyScript()); }
    }
}
