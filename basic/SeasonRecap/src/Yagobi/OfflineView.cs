using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Web.WebView2.Core;

namespace Yagobi
{
    /// <summary>off-view-v1 (기록실 업그레이드 ①, jacob 12-12 "전부"): 야고비 without FM.
    /// · The page hands over its last FM data ('off:live:key\nmeta\njson') when FM goes away and at most every 10 min of play;
    ///   it is kept gzipped in %LOCALAPPDATA%\Yagobi\offline (newest 4 careers).
    /// · Opened with FM off, the waiting screen lists those careers ("그동안 기록 보기"); picking one opens the dashboard on
    ///   the same address as always (so the page's own records in localStorage are there), but every request is answered
    ///   here: page files from the mod's live folder on disk, /api/live from the kept data, /api/version says "offline".
    /// · FM closed while the dashboard is up and the user chose "구경할게요" ('off:serve'): the same answering starts, so
    ///   screens never opened before no longer come up empty (their files used to come from FM).
    /// · FM comes back: answering stops and the real dashboard loads. Nothing runs while FM is on (no filter, no timer).</summary>
    internal sealed partial class MainForm
    {
        private bool _offline;
        private string _offKey, _offLive, _offDate;
        private byte[] _offJson;
        private EventHandler<CoreWebView2WebResourceRequestedEventArgs> _offHandler;
        private static readonly Regex OffSafePath = new Regex("^/[A-Za-z0-9][A-Za-z0-9._/-]{0,80}$", RegexOptions.CultureInvariant);

        private static string OffFolder => Path.Combine(Settings.Folder, "offline");

        private static string OffSafeKey(string key)
        {
            var sb = new StringBuilder();
            foreach (char c in key ?? "") if (char.IsLetterOrDigit(c) || c == ' ' || c == '_' || c == '-') sb.Append(c);
            string k = sb.ToString().Trim();
            return k.Length == 0 ? null : k.Length > 60 ? k.Substring(0, 60) : k;
        }

        /// <summary>'key\nmeta\njson' from the page: written off the UI thread, newest 4 careers kept.</summary>
        private void OfflineSave(string rest)
        {
            int a = rest.IndexOf('\n'), b = a < 0 ? -1 : rest.IndexOf('\n', a + 1);
            if (b < 0) return;
            string key = OffSafeKey(rest.Substring(0, a)), meta = rest.Substring(a + 1, b - a - 1).Trim(), json = rest.Substring(b + 1);
            if (key == null || json.Length < 50 || json[0] != '{') return;
            if (!(meta.StartsWith("{", StringComparison.Ordinal) && meta.EndsWith("}", StringComparison.Ordinal) && meta.Length < 800)) meta = "{}";
            System.Threading.Tasks.Task.Run(() =>
            {
                try
                {
                    Directory.CreateDirectory(OffFolder);
                    string file = Path.Combine(OffFolder, key + ".json.gz"), tmp = file + "." + Guid.NewGuid().ToString("N").Substring(0, 8) + ".tmp";
                    using (var fs = new FileStream(tmp, FileMode.Create, FileAccess.Write))
                    using (var gz = new GZipStream(fs, CompressionLevel.Fastest))
                    using (var w = new StreamWriter(gz, new UTF8Encoding(false)))
                        w.Write(json);
                    json = null;
                    if (File.Exists(file)) File.Replace(tmp, file, null, true); else File.Move(tmp, file);
                    File.WriteAllText(Path.Combine(OffFolder, key + ".meta"), meta, new UTF8Encoding(false));
                    var all = new DirectoryInfo(OffFolder).GetFiles("*.json.gz");
                    Array.Sort(all, (x, y) => y.LastWriteTimeUtc.CompareTo(x.LastWriteTimeUtc));
                    for (int i = 4; i < all.Length; i++)
                    {
                        try { string n = all[i].FullName; all[i].Delete(); File.Delete(n.Substring(0, n.Length - ".json.gz".Length) + ".meta"); } catch (Exception) { }
                    }
                    YLog.Write("FM 없이 보기용 기록 저장: " + key + " (" + (new FileInfo(file).Length / 1024) + " KB)");
                }
                catch (Exception e) { YLog.Write("[알림] FM 없이 보기용 기록 저장 실패: " + e.Message); }
            });
        }

        /// <summary>The careers that can be opened without FM, newest first, as a JS array for the waiting page.</summary>
        private static string OfflineListJs()
        {
            var sb = new StringBuilder("[");
            try
            {
                if (!Directory.Exists(OffFolder)) return "[]";
                var all = new DirectoryInfo(OffFolder).GetFiles("*.json.gz");
                Array.Sort(all, (x, y) => y.LastWriteTimeUtc.CompareTo(x.LastWriteTimeUtc));
                int n = 0;
                foreach (var f in all)
                {
                    if (n >= 4) break;
                    string key = f.Name.Substring(0, f.Name.Length - ".json.gz".Length), meta = "{}";
                    try { string m = File.ReadAllText(Path.Combine(OffFolder, key + ".meta"), Encoding.UTF8).Trim(); if (m.StartsWith("{", StringComparison.Ordinal) && m.EndsWith("}", StringComparison.Ordinal) && m.Length < 800) meta = m; } catch (Exception) { }
                    if (n++ > 0) sb.Append(',');
                    sb.Append("{key:'").Append(Js(key)).Append("',at:'").Append(f.LastWriteTime.ToString("M월 d일 HH:mm", CultureInfo.InvariantCulture)).Append("',m:'").Append(Js(meta)).Append("'}");   // parsed in yOff (a bad file drops one row, not the list)
                }
            }
            catch (Exception) { return "[]"; }
            return sb.Append(']').ToString();
        }

        private void PushOffline()
        {
            if (!_ready || _onDashboard || _offline || IsDisposed) return;
            try { _web.CoreWebView2.ExecuteScriptAsync("if(window.yOff)yOff(" + OfflineListJs() + ");"); } catch (Exception) { }
        }

        /// <summary>The mod's live folder in the game folder (AI edition first when both are there).</summary>
        private static string OfflineLiveDir()
        {
            string game = Updater.GameDir();
            if (game == null) return null;
            foreach (var ed in Updater.ModFolders)
            {
                string live = Path.Combine(game, "BepInEx", "plugins", ed, "live");
                if (File.Exists(Path.Combine(live, "app.js")) && File.Exists(Path.Combine(live, "index.html"))) return live;
            }
            return null;
        }

        /// <summary>Starts answering the page's requests here. key = a kept career (waiting page), or null = keep the page as it is (FM just closed).</summary>
        private bool OfflineStart(string key, bool navigate)
        {
            if (!_ready || IsDisposed) return false;
            string live = OfflineLiveDir();
            if (live == null) { YLog.Write("[알림] FM 없이 보기: 모드 화면 파일 폴더를 못 찾음"); return false; }
            byte[] json = null; string date = null;
            if (key != null)
            {
                key = OffSafeKey(key);
                try
                {
                    string file = key == null ? null : Path.Combine(OffFolder, key + ".json.gz");
                    if (file == null || !File.Exists(file)) return false;
                    using (var fs = File.OpenRead(file)) using (var gz = new GZipStream(fs, CompressionMode.Decompress)) using (var ms = new MemoryStream()) { gz.CopyTo(ms); json = ms.ToArray(); }
                    var m = Regex.Match(Encoding.UTF8.GetString(json, 0, Math.Min(json.Length, 4000)), "\"gameDate\"\\s*:\\s*\"([0-9-]{8,10})");
                    if (m.Success) date = m.Groups[1].Value;
                }
                catch (Exception e) { YLog.Write("[알림] FM 없이 보기: 기록 못 읽음 " + e.Message); return false; }
            }
            _offLive = live; _offKey = key; _offJson = json; _offDate = date; _offReport = null; _offClub = null;
            if (!_offline)
            {
                _offline = true;
                var core = _web.CoreWebView2;
                _offHandler = (s, e) => { try { OfflineAnswer(core, e); } catch (Exception error) { YLog.Write("[알림] FM 없이 보기 응답 실패: " + error.Message); } };
                core.AddWebResourceRequestedFilter(_home + "*", CoreWebView2WebResourceContext.All);
                core.WebResourceRequested += _offHandler;
            }
            YLog.Write("FM 없이 보기 시작" + (key != null ? ": " + key : " (FM이 꺼진 뒤 그대로)"));
            _onDashboard = false;
            _retry.Start();   // CheckServer: FM back → real dashboard
            if (navigate) _web.CoreWebView2.Navigate(DashboardAddress);
            return true;
        }

        private void OfflineStop()
        {
            if (!_offline) return;
            _offline = false;
            try { var core = _web.CoreWebView2; core.WebResourceRequested -= _offHandler; core.RemoveWebResourceRequestedFilter(_home + "*", CoreWebView2WebResourceContext.All); } catch (Exception) { }
            _offHandler = null; _offJson = null; _offKey = null; _offLive = null; _offReport = null; _offClub = null;
            YLog.Write("FM 없이 보기 끝 (FM 연결)");
        }

        private void OfflineAnswer(CoreWebView2 core, CoreWebView2WebResourceRequestedEventArgs e)
        {
            if (!_offline) return;
            Uri uri;
            if (!Uri.TryCreate(e.Request.Uri, UriKind.Absolute, out uri)) return;
            string path = uri.AbsolutePath, method = e.Request.Method ?? "GET";
            if (path == "/" || path == "/index.html" || path == "/" + IsolatedEntry) path = "/index.html";
            if (path == "/api/version")
            {
                OffSend(core, e, 200, "application/json", Encoding.UTF8.GetBytes("{\"version\":" + (_offJson != null ? "1" : "0") + ",\"offline\":\"" + (_offDate ?? "") + "\"}"));
                return;
            }
            if (path == "/api/live")
            {
                if (_offJson != null) OffSend(core, e, 200, "application/json; charset=utf-8", _offJson);
                else OffSend(core, e, 503, "application/json", Encoding.UTF8.GetBytes("{\"offline\":true}"));
                return;
            }
            if (path == "/report" && method == "GET")
            {
                // the season report the mod last saved for this club (문서 …\YagobiRecap); the live one is made inside FM
                byte[] html = OfflineReport();
                if (html != null) OffSend(core, e, 200, "text/html; charset=utf-8", html);
                else OffSend(core, e, 200, "text/html; charset=utf-8", Encoding.UTF8.GetBytes("<!doctype html><meta charset=utf-8><body style=\"background:#0b1018;color:#cfd6e2;font:15px system-ui;display:grid;place-items:center;height:90vh;margin:0\"><p>저장된 시즌 결산이 아직 없어요. FM을 켜면 지금 시즌 결산이 나와요.</p></body>"));
                return;
            }
            if (path.StartsWith("/api/", StringComparison.Ordinal) || path.StartsWith("/img/", StringComparison.Ordinal) || path == "/report" || method != "GET")
            {
                OffSend(core, e, path.StartsWith("/img/", StringComparison.Ordinal) ? 404 : 503, "application/json", Encoding.UTF8.GetBytes("{\"offline\":true}"));
                return;
            }
            if (!OffSafePath.IsMatch(path) || path.Contains("..") || path.Contains("//")) { OffSend(core, e, 404, "text/plain", Encoding.UTF8.GetBytes("not found")); return; }
            string file = Path.Combine(_offLive, path.Substring(1).Replace('/', Path.DirectorySeparatorChar));
            string full = Path.GetFullPath(file);
            if (!full.StartsWith(Path.GetFullPath(_offLive), StringComparison.OrdinalIgnoreCase) || !File.Exists(full)) { OffSend(core, e, 404, "text/plain", Encoding.UTF8.GetBytes("not found")); return; }
            OffSend(core, e, 200, OffType(full), File.ReadAllBytes(full));
        }

        private string _offClub, _offReport;
        private static string OffNorm(string s) { var sb = new StringBuilder(); foreach (char c in s ?? "") if (char.IsLetterOrDigit(c)) sb.Append(char.ToLowerInvariant(c)); return sb.ToString(); }

        /// <summary>Newest saved report HTML of the kept career's club under 문서\...\YagobiRecap (a '_view' copy first), or null.</summary>
        private byte[] OfflineReport()
        {
            try
            {
                if (_offReport == null)
                {
                    _offReport = "";
                    string club = _offClub;
                    if (club == null && _offJson != null) { var m = Regex.Match(Encoding.UTF8.GetString(_offJson, 0, Math.Min(_offJson.Length, 6000)), "\"club\"\\s*:\\s*\"([^\"]{1,80})\""); if (m.Success) club = m.Groups[1].Value; }
                    string want = OffNorm(club);
                    string docs = Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments);
                    string root = string.IsNullOrEmpty(docs) ? null : Path.Combine(docs, "Sports Interactive", "Football Manager 27", "YagobiRecap");
                    if (root != null && !Directory.Exists(root)) root = Path.Combine(Path.GetDirectoryName(root), "SeasonReviews-KO");   // name-v1: same rule as the mod (Plugin.ReportFolder)
                    if (want.Length > 0 && root != null && Directory.Exists(root))
                    {
                        FileInfo best = null; bool bestView = false;
                        foreach (var path in Directory.EnumerateFiles(root, "*.html", SearchOption.AllDirectories))
                        {
                            var f = new FileInfo(path);
                            if (!OffNorm(Path.GetFileNameWithoutExtension(f.Name)).StartsWith(want, StringComparison.Ordinal) || f.Length < 2000) continue;
                            bool view = f.Name.EndsWith("_view.html", StringComparison.OrdinalIgnoreCase);
                            if (best == null || (view && !bestView) || (view == bestView && f.LastWriteTimeUtc > best.LastWriteTimeUtc)) { best = f; bestView = view; }
                        }
                        if (best != null) _offReport = best.FullName;
                    }
                }
                return _offReport.Length > 0 && File.Exists(_offReport) ? File.ReadAllBytes(_offReport) : null;
            }
            catch (Exception e) { YLog.Write("[알림] FM 없이 보기: 시즌 결산 파일 못 찾음 " + e.Message); return null; }
        }

        private static string OffType(string file)
        {
            switch (Path.GetExtension(file).ToLowerInvariant())
            {
                case ".html": return "text/html; charset=utf-8";
                case ".js": return "text/javascript; charset=utf-8";
                case ".css": return "text/css; charset=utf-8";
                case ".json": return "application/json; charset=utf-8";
                case ".png": return "image/png";
                case ".jpg": case ".jpeg": return "image/jpeg";
                case ".webp": return "image/webp";
                case ".svg": return "image/svg+xml";
                case ".woff2": return "font/woff2";
                default: return "application/octet-stream";
            }
        }

        private void OffSend(CoreWebView2 core, CoreWebView2WebResourceRequestedEventArgs e, int status, string type, byte[] body)
        {
            // Preserve the same policy on offline top-level documents and their report iframe.
            string policy = _ovShare && type.StartsWith("text/html", StringComparison.OrdinalIgnoreCase)
                ? "Cross-Origin-Opener-Policy: same-origin\r\nCross-Origin-Embedder-Policy: credentialless\r\n" : "";
            e.Response = core.Environment.CreateWebResourceResponse(new MemoryStream(body, false), status, status == 200 ? "OK" : status == 404 ? "Not Found" : "Unavailable",
                policy + "Content-Type: " + type + "\r\nCache-Control: no-store\r\nAccess-Control-Allow-Origin: *");
        }
    }
}
