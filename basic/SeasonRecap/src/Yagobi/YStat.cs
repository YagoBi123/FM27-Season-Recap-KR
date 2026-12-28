using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;

namespace Yagobi
{
    /// <summary>
    /// 🧪 Yagobi Stat (실험 기능, 기본 꺼짐): swaps FM27's match-rating formula for ours.
    ///
    /// FM keeps the formula in shared\data\simatch.fmf → simatch/player_ratings_data.jsb. We never ship that file: each
    /// preset is a ~5 KB patch (YStat-*.ysp) that rebuilds the modded file from the user's OWN original copy (only our
    /// rating table and the archive's index are new bytes; everything else is copied from their file). The result must
    /// match a known SHA-256, or nothing is written.
    ///
    /// Rules: only when FM is fully closed (a pick made while FM runs waits and is applied the moment FM closes); the
    /// original is backed up twice first (same places as the old Yagobi Stat installer, so either tool can restore);
    /// an unknown file (FM updated, or another rating mod such as Realistic Football) is never touched. Nothing at all
    /// happens until the user picks something in 설정 → 실험 기능 (no ystat.txt = not managed).
    /// </summary>
    internal static class YStat
    {
        public const string Version = "1.6.0";
        // ys16-v1 (jacob 12-12): one line per FM27 build. Each line has FM's original simatch.fmf, its Steam build and our
        // three presets made from THAT original (YStat-<fm>-<preset>.ysp). A Steam update (27.1 -> 27.2) swaps the file for the
        // new original, so the user's pick is simply rebuilt on the new line. preset row: name, sha, 🧮 table, resource.
        private sealed class Line { public string Fm, Stock, Build, StockTab; public string[][] Presets; }
        private static readonly Line[] Lines =
        {
            // FM 27.1.x (Steam build 26797085): 1.5.2 (12-08, Fable PASS) — defenders back to FM's level, GK trimmed
            new Line { Fm = "271", Stock = "6FC7B8A856B08D485D90A4287340A02324E39921415D38D3A1C38D80AE05C745", Build = "26797085", StockTab = "stock", Presets = new[] {
                new[] { "salty", "E45407B360BA8E816AE45468C97E38BD30D74D25AAAAA7E773D76D81174A44F3", "salty15", "YStat-271-salty.ysp" },
                new[] { "base", "B41C0E2F2EDFCBD14A3162E2C0075184406743C6C97FDD3F3AF8337C413EC7C1", "base15", "YStat-271-base.ysp" },
                new[] { "generous", "20EE6A8626F44BB30CDE2F13FD81D75D7B3942D8AC045517DEAD7023EDFFD1DF", "generous15", "YStat-271-generous.ysp" } } },
            // FM 27.2 (Steam build 27154886): the same 1.5.2 weights; 27.2's new rating block also takes FM's new 90-minute
            // starting points (GK -0.10 ...), the 27.1 block keeps the 27.1 ones, so it is right whichever block FM reads
            new Line { Fm = "272", Stock = "0AB88D25730B5E460FDF0F93FFB26D040E018B17FFDCDFC54267A38FE9E0FA21", Build = "27154886", StockTab = "stock272", Presets = new[] {
                new[] { "salty", "B3DF8DA8B9F4F369348E069825D8EA88C8D78C6108F1A96D32E1E7D21F24F699", "salty16", "YStat-272-salty.ysp" },
                new[] { "base", "5C4736A884B3F8CED372147B1149AD2CD0CF50D2591F212189CFF721BF47DF27", "base16", "YStat-272-base.ysp" },
                new[] { "generous", "343F0E6C44893866509278FA6B129908A9DB5AA6C71F29F68A6A864773CA8514", "generous16", "YStat-272-generous.ysp" } } },
        };
        // Earlier private test builds (1.0-1.3): ours, so we may switch away from them (with a stock backup).
        private static readonly string[] Old =
        {
            "8C4F5A517098D6AB96D96CB3805F1682EBB428EE4801BC9178D1F9FADAADC744", "7142794EE94749511AE09613896F0A267649DB1B8DEDB59916D129D8EB1CA337",
            "23568A86B157E9C5E122F845C2747B2E07D909EEAD98BFB17636233758432317", "869174E4D1A1963784EDC14205765E891CED9F0A0B811FBA948DA1A9A4EAB654",
            "5558CB825211EAEC2516DDEEEB94B25B7FEEDB2860F68715A2C59742689B1A09", "4476B56369D60A5921F9A40A4D78766CD135C6C4109E49F08EF91B9618B6AE01",
            "785D6782548B3B446CCE0C9DF726B545C5A106396DF7578E775CE08EF66ADF59",
            // 1.4 (salty, base, generous)
            "4958B9AC4366C1CE2462447E1E2255045EDA9957518B4E1DDE65AB95EC540829", "578281E06CCF416F86FF1B07C115ABFFFE1013A2785239328E1527F55F3B9271",
            "A54EEC3C3CFD94B05964AEA70118EF4CC1831B71A4139FFD634380AA255D6369",
            // 1.5 (12-07, the public presets up to 1.5.0)
            "6DBD69015FF4A1495BE66CA4F1579ECED09EE8CF0CDAF706354F92B80BEFB2E0", "3DD723F66FEF646878B693F8D04361F1A6BB025D3377436D95A236B0EDF53BBA",
            "4EC93DB442920D69273DEA1366379A95166FD9EFE6669C6597934EF88F4D227A",
        };
        // Files we know but never touch. Personal "야고비 AI 선발" builds (AI team-picking weights + a Yagobi Stat
        // table, made for one PC): shown by name, rated with the table inside. Other rating mods: shown as such.
        private static readonly string[][] Known =
        {
            new[] { "7A8B2E4A3CD77C3FAA643B8CF18EE05D2C70C97C9C973CDB932A51F2B3975EB1", "aisel", "generous14" },
            new[] { "B52AB742E462BC993774ECBA922C5E368D08955528CA7EBBBE1FDA71C5E01879", "aisel", "generous15" },
            new[] { "6592EB836CE8F61BB5C2DA781DDA2C5D05A4141E0953AB4EBAEB0C7C8451441F", "aisel", "generous15" }, new[] { "29B3AA8F62344F0C6795FC3F827F90E6C35D7FFF7E781461A5A2BBAE182DF68D", "aisel", "generous15" },   // 1.5.1 / 1.5.2 + AI (27.1)
            new[] { "3747B8575E0676D5360868B0A0EBCE12DE5E210C1838F6D070B196E1555A7DAD", "aisel", "generous15" },   // 1.5.2 + AI v1 (27.2; ported with 27.1 starting points)
            new[] { "73FFC99FB513EABBD3E572AD5E8FF07C9DC9D0360580967CEE4163A761E5AEFD", "aisel", "generous15" },   // 1.5.2 + AI v2 (27.2; ported with 27.1 starting points)
            new[] { "586238D384F0956BED52211237357E15E857965936402C57F62E6EC7AD1B74C5", "aisel", "generous16" },   // 1.6 + AI v2 (27.2.1)
            new[] { "2FD9A198C2C7B786C3ACFF3BBEFC37BA75A296B62BEB217C7BC74B60DACD5131", "rf", "" },   // Realistic Football 1.7
        };

        private static readonly object Gate = new object();
        private static string _err = "", _done = "";
        private static DateTime _nextTry = DateTime.MinValue;

        private static string Local(params string[] parts)
        {
            string root = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            foreach (var p in parts) root = Path.Combine(root, p);
            return root;
        }
        private static string WantFile => Local("Yagobi", "ystat.txt");
        private static string Backup2 => Local("YagobiStat", "backup", "simatch.fmf");
        private static string Simatch(string game) => Path.Combine(game, "shared", "data", "simatch.fmf");
        private static string Backup1(string game) => Simatch(game) + ".yagobistat-backup";

        /// <summary>What the user picked: stock / salty / base / generous, or null = never picked (Yagobi leaves the file alone).</summary>
        public static string Want
        {
            get
            {
                try
                {
                    if (!File.Exists(WantFile)) return null;
                    string w = File.ReadAllText(WantFile, Encoding.UTF8).Trim().Trim('﻿').Trim();
                    return w == "stock" || PresetSha(w) != null ? w : null;
                }
                catch (Exception) { return null; }
            }
        }

        private static bool IsName(string name) { foreach (var p in Lines[0].Presets) if (p[0] == name) return true; return false; }
        private static string PresetSha(string name) => IsName(name) ? name : null;   // a known preset name (kept for old callers)
        private static string[] Row(Line l, string name) { foreach (var p in l.Presets) if (p[0] == name) return p; return null; }
        private static bool Ready(Line l) { foreach (var p in l.Presets) if (p[1].StartsWith("@", StringComparison.Ordinal)) return false; return true; }

        /// <summary>The FM build line a file belongs to (its original or one of our presets made from it); 1.0-1.5 = 27.1.</summary>
        private static Line LineOf(string sha)
        {
            if (sha == null) return null;
            foreach (var l in Lines)
            {
                if (sha == l.Stock) return l;
                foreach (var p in l.Presets) if (p[1] == sha) return l;
            }
            foreach (var o in Old) if (o == sha) return Lines[0];
            return null;
        }

        /// <summary>stock / salty / base / generous / old / other / none.</summary>
        private static string Kind(string sha)
        {
            if (sha == null) return "none";
            foreach (var l in Lines)
            {
                if (sha == l.Stock) return "stock";
                foreach (var p in l.Presets) if (p[1] == sha) return p[0];
            }
            foreach (var o in Old) if (o == sha) return "old";
            return "other";
        }

        // simatch.fmf is 1.3 MB: hashed again only when its size or time changed.
        private static string _shaPath; private static long _shaLen; private static DateTime _shaTime; private static string _shaVal;
        private static string FileSha(string path)
        {
            try
            {
                var fi = new FileInfo(path);
                if (!fi.Exists) return null;
                if (path == _shaPath && fi.Length == _shaLen && fi.LastWriteTimeUtc == _shaTime) return _shaVal;
                string sha = Sha(File.ReadAllBytes(path));
                _shaPath = path; _shaLen = fi.Length; _shaTime = fi.LastWriteTimeUtc; _shaVal = sha;
                return sha;
            }
            catch (Exception) { return null; }
        }
        private static string Sha(byte[] data)
        {
            using (var h = SHA256.Create()) return BitConverter.ToString(h.ComputeHash(data)).Replace("-", "");
        }

        public static bool FmRunning()
        {
            foreach (var name in new[] { "fm", "FM27", "Football Manager 27" })
            {
                Process[] list = null;
                try { list = Process.GetProcessesByName(name); } catch (Exception) { }
                if (list == null) continue;
                bool any = list.Length > 0;
                foreach (var p in list) p.Dispose();
                if (any) return true;
            }
            return false;
        }

        /// <summary>True when a pick is waiting (the file is not what the user picked yet).</summary>
        public static bool Pending
        {
            get
            {
                string want = Want, game = Updater.GameDir();
                if (want == null || game == null) return false;
                string cur = Kind(FileSha(Simatch(game)));
                return cur != want && cur != "other" && cur != "none";
            }
        }

        public static void SetWant(string want)
        {
            if (want != "stock" && PresetSha(want) == null) return;
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(WantFile));
                File.WriteAllText(WantFile, want, new UTF8Encoding(false));
                _err = ""; _done = ""; _nextTry = DateTime.MinValue;
                YLog.Write("[Yagobi Stat] 고름: " + want);
            }
            catch (Exception e) { _err = "save"; YLog.Write("[Yagobi Stat] 고른 값 저장 실패: " + e.Message); }
        }

        /// <summary>Applies the pick when FM is closed. Cheap when nothing is waiting; a failure retries after 60 s.</summary>
        public static void Tick()
        {
            lock (Gate)
            {
                try
                {
                    string want = Want, game = Updater.GameDir();
                    if (want == null || game == null) return;
                    string path = Simatch(game), curSha = FileSha(path), cur = Kind(curSha);
                    if (cur == want) { if (_err != "") _err = ""; return; }
                    if (cur == "other") { _err = "other"; return; }   // an FM build we don't know yet, or another rating mod: never touched
                    if (cur == "none") { _err = "nofile"; return; }
                    Line line = LineOf(curSha);
                    if (line == null || (want != "stock" && !Ready(line))) { _err = "other"; return; }
                    string Stock = line.Stock;
                    if (DateTime.UtcNow < _nextTry) return;
                    if (FmRunning()) { _err = "fm"; return; }
                    _nextTry = DateTime.UtcNow.AddSeconds(60);

                    // 1. The user's own original: the live file, or one of the two backups.
                    byte[] stock = null;
                    if (cur == "stock") stock = File.ReadAllBytes(path);
                    else
                        foreach (var bk in new[] { Backup1(game), Backup2 })
                            try { if (File.Exists(bk)) { var b = File.ReadAllBytes(bk); if (Sha(b) == Stock) { stock = b; break; } } } catch (Exception) { }
                    if (stock == null || Sha(stock) != Stock) { _err = "nostock"; YLog.Write("[Yagobi Stat] 원본 백업이 없어 멈춤 (지금 파일: " + cur + ")"); return; }

                    // 2. Back the original up (both places) before the first change.
                    foreach (var bk in new[] { Backup1(game), Backup2 })
                    {
                        try
                        {
                            if (File.Exists(bk) && Sha(File.ReadAllBytes(bk)) == Stock) continue;
                            Directory.CreateDirectory(Path.GetDirectoryName(bk));
                            File.WriteAllBytes(bk, stock);
                        }
                        catch (Exception e) { YLog.Write("[Yagobi Stat] 백업 못 씀 (" + bk + "): " + e.Message); }
                    }
                    bool backed = false;   // ys16-v1: a stale backup from another FM build doesn't count
                    foreach (var bk in new[] { Backup1(game), Backup2 }) try { if (File.Exists(bk) && Sha(File.ReadAllBytes(bk)) == Stock) backed = true; } catch (Exception) { }
                    if (!backed) { _err = "backup"; return; }

                    // 3. Build the file and check it before it goes in.
                    var row = want == "stock" ? null : Row(line, want);
                    if (want != "stock" && row == null) { _err = "patch"; return; }
                    byte[] next = want == "stock" ? stock : Patch(stock, row[3]);
                    string wantSha = want == "stock" ? Stock : row[1];
                    if (next == null || Sha(next) != wantSha) { _err = "patch"; YLog.Write("[Yagobi Stat] 만든 파일 지문이 달라 멈춤: " + want); return; }

                    // 4. Write next to it, then swap (a half-written simatch.fmf never exists).
                    string tmp = path + ".yagobi-tmp";
                    File.WriteAllBytes(tmp, next);
                    if (FileShaNoCache(tmp) != wantSha) { TryDelete(tmp); _err = "write"; return; }
                    if (FmRunning()) { TryDelete(tmp); _err = "fm"; _nextTry = DateTime.MinValue; return; }
                    File.Copy(tmp, path, true);
                    TryDelete(tmp);
                    _shaPath = null;
                    if (FileSha(path) != wantSha) { _err = "write"; return; }
                    WriteCfg(game, line, want);
                    _err = ""; _done = want; _nextTry = DateTime.MinValue;
                    YLog.Write("[Yagobi Stat] 바꿈: " + cur + " → " + want);
                }
                catch (UnauthorizedAccessException e) { _err = "access"; YLog.Write("[Yagobi Stat] 권한이 없어 못 바꿈: " + e.Message); }
                catch (IOException e) { _err = "busy"; YLog.Write("[Yagobi Stat] 파일을 쓰는 중이라 못 바꿈: " + e.Message); }
                catch (Exception e) { _err = "error"; YLog.Write("[Yagobi Stat] 실패: " + e.Message); }
            }
        }

        private static string FileShaNoCache(string path) { try { return Sha(File.ReadAllBytes(path)); } catch (Exception) { return null; } }
        private static void TryDelete(string path) { try { File.Delete(path); } catch (Exception) { } }

        /// <summary>Rebuilds a preset from the original. .ysp: "YSP1", srcSha[32], dstSha[32], u32 len, u32 n, then n ops:
        /// 0 off len (copy from the original) or 1 len bytes (new bytes).</summary>
        private static byte[] Patch(byte[] stock, string resource)
        {
            byte[] p;
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream(resource))
            {
                if (s == null) return null;
                p = new byte[s.Length];
                int got = 0; while (got < p.Length) { int r = s.Read(p, got, p.Length - got); if (r <= 0) return null; got += r; }
            }
            if (p.Length < 76 || p[0] != (byte)'Y' || p[1] != (byte)'S' || p[2] != (byte)'P' || p[3] != (byte)'1') return null;
            int len = BitConverter.ToInt32(p, 68), n = BitConverter.ToInt32(p, 72), k = 76;
            if (len <= 0 || len > 64 * 1024 * 1024) return null;
            var o = new byte[len]; int at = 0;
            for (int i = 0; i < n; i++)
            {
                byte t = p[k++];
                if (t == 0)
                {
                    int off = BitConverter.ToInt32(p, k), ln = BitConverter.ToInt32(p, k + 4); k += 8;
                    if (off < 0 || ln < 0 || off + ln > stock.Length || at + ln > len) return null;
                    Buffer.BlockCopy(stock, off, o, at, ln); at += ln;
                }
                else if (t == 1)
                {
                    int ln = BitConverter.ToInt32(p, k); k += 4;
                    if (ln < 0 || k + ln > p.Length || at + ln > len) return null;
                    Buffer.BlockCopy(p, k, o, at, ln); at += ln; k += ln;
                }
                else return null;
            }
            return at == len ? o : null;
        }

        private static bool _cfgSeen;
        /// <summary>own-live-v1 (PC 12-24): an in-app update before this one emptied mod-ystatcfg.js, so 평점 해설 went back to the
        /// plain table. Once per run: when our formula is in the game and that file is empty or gone, it is written again.</summary>
        public static void KeepCfg()
        {
            if (_cfgSeen) return;
            _cfgSeen = true;
            lock (Gate)
            {
                try
                {
                    string game = Updater.GameDir(); if (game == null) return;
                    string sha = FileSha(Simatch(game)), cur = Kind(sha);
                    Line line = LineOf(sha);
                    if (line == null || Row(line, cur) == null) return;
                    foreach (var ed in new[] { "SeasonRecapAI", "SeasonRecapKR", "SeasonRecap" })
                    {
                        string live = Path.Combine(game, "BepInEx", "plugins", ed, "live");
                        var file = new FileInfo(Path.Combine(live, "mod-ystatcfg.js"));
                        if (!Directory.Exists(live) || (file.Exists && file.Length > 3)) continue;
                        WriteCfg(game, line, cur);
                        YLog.Write("[Yagobi Stat] 평점 해설 설정을 다시 씀: " + cur);
                        return;
                    }
                }
                catch (Exception e) { YLog.Write("[Yagobi Stat] 평점 해설 설정 확인 실패: " + e.Message); }
            }
        }

        /// <summary>Tells the dashboard which formula is in the game (mod-ystatcfg.js, same file the old installer wrote),
        /// so the report's 🧮 평점 해설 uses the right table.</summary>
        private static void WriteCfg(string game, Line line, string state)
        {
            var r = state == "stock" ? null : Row(line, state);
            string tab = r != null ? r[2] : line.StockTab;
            string js = "/* 야고비가 쓴 파일: 지금 게임에 들어간 평점 공식 (설정 → 실험 기능 → Yagobi Stat) */\r\nwindow.YG_YSTAT = { preset: '" + tab + "', version: '" + Version + "', at: '" + DateTime.Now.ToString("yyyy-MM-dd HH:mm") + "', by: 'yagobi' };\r\n";
            foreach (var ed in new[] { "SeasonRecapAI", "SeasonRecapKR", "SeasonRecap" })
            {
                try
                {
                    string live = Path.Combine(game, "BepInEx", "plugins", ed, "live");
                    if (Directory.Exists(live)) File.WriteAllText(Path.Combine(live, "mod-ystatcfg.js"), js, new UTF8Encoding(true));
                }
                catch (Exception e) { YLog.Write("[Yagobi Stat] 설정 파일 못 씀 (" + ed + "): " + e.Message); }
            }
        }

        /// <summary>야고비 삭제: puts FM's own formula back (when Yagobi changed it and FM is closed) and forgets the pick,
        /// so removing Yagobi never leaves a changed game file behind.</summary>
        public static void RestoreForUninstall()
        {
            try
            {
                if (Want == null) return;
                string game = Updater.GameDir();
                string cur = game == null ? "none" : Kind(FileSha(Simatch(game)));
                if (cur != "stock" && cur != "other" && cur != "none")
                {
                    if (FmRunning()) { YLog.Write("[Yagobi Stat] 삭제: FM이 켜져 있어 원본으로 못 되돌림 (FM을 끈 뒤 Steam 무결성 확인 · 게임패스는 Xbox 앱 확인 및 복구)"); return; }
                    SetWant("stock"); _nextTry = DateTime.MinValue; Tick();
                }
                TryDelete(WantFile);
                YLog.Write("[Yagobi Stat] 삭제: 원본으로 되돌리고 고른 값 지움");
            }
            catch (Exception e) { YLog.Write("[Yagobi Stat] 삭제 중 되돌리기 실패: " + e.Message); }
        }

        /// <summary>Steam's build id for FM27 (appmanifest next to steamapps\common), or null. Read only for an unknown file.</summary>
        private static string _buildDir, _buildVal;
        private static string SteamBuild(string game)
        {
            try
            {
                if (game == _buildDir) return _buildVal;
                _buildDir = game; _buildVal = null;
                var common = Directory.GetParent(game); var apps = common == null ? null : common.Parent;
                if (apps == null || !apps.Exists) return null;
                string inst = Path.GetFileName(game.TrimEnd('\\', '/'));
                foreach (var f in Directory.GetFiles(apps.FullName, "appmanifest_*.acf"))
                {
                    string t = File.ReadAllText(f);
                    var mi = System.Text.RegularExpressions.Regex.Match(t, "\"installdir\"\\s+\"([^\"]*)\"");
                    if (!mi.Success || !string.Equals(mi.Groups[1].Value, inst, StringComparison.OrdinalIgnoreCase)) continue;
                    var mb = System.Text.RegularExpressions.Regex.Match(t, "\"buildid\"\\s+\"(\\d+)\"");
                    if (mb.Success) _buildVal = mb.Groups[1].Value;
                    break;
                }
                return _buildVal;
            }
            catch (Exception) { return null; }
        }

        /// <summary>State for the 실험 기능 card: {"cur":..,"oth":..(other: aisel/rf/mod/fmupdate),"rate":..,"want":..,"pending":..,"fm":..,"err":..,"done":..,"ver":..}.</summary>
        public static string Json()
        {
            string game = Updater.GameDir(), want = Want, cur = game == null ? "nogame" : Kind(FileSha(Simatch(game)));
            bool pending = want != null && cur != want && cur != "other" && cur != "none" && cur != "nogame";
            string oth = "", rate = "";
            if (cur == "other")
            {
                string sha = FileSha(Simatch(game));
                foreach (var k in Known) if (k[0] == sha) { oth = k[1]; rate = k[2]; }
                if (oth == "") { string b = SteamBuild(game); bool known = false; foreach (var l in Lines) if (l.Build == b) known = true; oth = b != null && !known ? "fmupdate" : "mod"; }
            }
            // ys16-v1: the 🧮 table of the file in the game now (line-aware: 27.1 → *15, 27.2 → *16 / stock272)
            string tab = rate, line = "";
            if (game != null && cur != "other" && cur != "none" && cur != "nogame")
            {
                Line l = LineOf(FileSha(Simatch(game)));
                if (l != null) { line = l.Fm; var r = Row(l, cur); tab = r != null ? r[2] : cur == "stock" ? l.StockTab : ""; }
            }
            return "{\"cur\":\"" + cur + "\",\"oth\":\"" + oth + "\",\"rate\":\"" + rate + "\",\"tab\":\"" + tab + "\",\"line\":\"" + line + "\",\"want\":\"" + (want ?? "") + "\",\"pending\":" + (pending ? "true" : "false")
                + ",\"fm\":" + (FmRunning() ? "true" : "false") + ",\"err\":\"" + _err + "\",\"done\":\"" + _done + "\",\"ver\":\"" + Version + "\"}";
        }
    }
}
