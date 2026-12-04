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
        public const string Version = "1.4.0";
        // FM27 27.1.x original simatch.fmf (Steam build 26797085).
        private const string Stock = "6FC7B8A856B08D485D90A4287340A02324E39921415D38D3A1C38D80AE05C745";
        private static readonly string[][] Presets =
        {
            new[] { "salty", "4958B9AC4366C1CE2462447E1E2255045EDA9957518B4E1DDE65AB95EC540829", "salty14" },
            new[] { "base", "578281E06CCF416F86FF1B07C115ABFFFE1013A2785239328E1527F55F3B9271", "base14" },
            new[] { "generous", "A54EEC3C3CFD94B05964AEA70118EF4CC1831B71A4139FFD634380AA255D6369", "generous14" },
        };
        // Earlier private test builds (1.0-1.3): ours, so we may switch away from them (with a stock backup).
        private static readonly string[] Old =
        {
            "8C4F5A517098D6AB96D96CB3805F1682EBB428EE4801BC9178D1F9FADAADC744", "7142794EE94749511AE09613896F0A267649DB1B8DEDB59916D129D8EB1CA337",
            "23568A86B157E9C5E122F845C2747B2E07D909EEAD98BFB17636233758432317", "869174E4D1A1963784EDC14205765E891CED9F0A0B811FBA948DA1A9A4EAB654",
            "5558CB825211EAEC2516DDEEEB94B25B7FEEDB2860F68715A2C59742689B1A09", "4476B56369D60A5921F9A40A4D78766CD135C6C4109E49F08EF91B9618B6AE01",
            "785D6782548B3B446CCE0C9DF726B545C5A106396DF7578E775CE08EF66ADF59",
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

        private static string PresetSha(string name)
        {
            foreach (var p in Presets) if (p[0] == name) return p[1];
            return null;
        }

        /// <summary>stock / salty / base / generous / old / other / none.</summary>
        private static string Kind(string sha)
        {
            if (sha == null) return "none";
            if (sha == Stock) return "stock";
            foreach (var p in Presets) if (p[1] == sha) return p[0];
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
                    if (cur == "other") { _err = "other"; return; }   // FM updated, or another rating mod: never touched
                    if (cur == "none") { _err = "nofile"; return; }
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
                    if (!(File.Exists(Backup1(game)) || File.Exists(Backup2))) { _err = "backup"; return; }

                    // 3. Build the file and check it before it goes in.
                    byte[] next = want == "stock" ? stock : Patch(stock, want);
                    string wantSha = want == "stock" ? Stock : PresetSha(want);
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
                    WriteCfg(game, want);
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
        private static byte[] Patch(byte[] stock, string name)
        {
            byte[] p;
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("YStat-" + name + ".ysp"))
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

        /// <summary>Tells the dashboard which formula is in the game (mod-ystatcfg.js, same file the old installer wrote),
        /// so the report's 🧮 평점 해설 uses the right table.</summary>
        private static void WriteCfg(string game, string state)
        {
            string tab = state;
            foreach (var p in Presets) if (p[0] == state) tab = p[2];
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
                    if (FmRunning()) { YLog.Write("[Yagobi Stat] 삭제: FM이 켜져 있어 원본으로 못 되돌림 (FM을 끈 뒤 Steam 무결성 확인)"); return; }
                    SetWant("stock"); _nextTry = DateTime.MinValue; Tick();
                }
                TryDelete(WantFile);
                YLog.Write("[Yagobi Stat] 삭제: 원본으로 되돌리고 고른 값 지움");
            }
            catch (Exception e) { YLog.Write("[Yagobi Stat] 삭제 중 되돌리기 실패: " + e.Message); }
        }

        /// <summary>State for the 실험 기능 card: {"cur":..,"want":..,"pending":..,"fm":..,"err":..,"done":..,"ver":..}.</summary>
        public static string Json()
        {
            string game = Updater.GameDir(), want = Want, cur = game == null ? "nogame" : Kind(FileSha(Simatch(game)));
            bool pending = want != null && cur != want && cur != "other" && cur != "none" && cur != "nogame";
            return "{\"cur\":\"" + cur + "\",\"want\":\"" + (want ?? "") + "\",\"pending\":" + (pending ? "true" : "false")
                + ",\"fm\":" + (FmRunning() ? "true" : "false") + ",\"err\":\"" + _err + "\",\"done\":\"" + _done + "\",\"ver\":\"" + Version + "\"}";
        }
    }
}
