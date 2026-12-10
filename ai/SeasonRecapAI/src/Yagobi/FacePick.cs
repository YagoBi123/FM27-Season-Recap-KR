using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace Yagobi
{
    /// <summary>face-dir-v1 (6.1): the face pack folder picked in ⚙️ 설정 → 도움 · 문제 해결 → 🖼️ 얼굴 팩 폴더. Stored in
    /// %LOCALAPPDATA%\Yagobi\facepack.txt; the game mod reads that file on every artwork load (Plugin.FacePackSetting),
    /// so a pack on another drive shows faces without restarting FM. Messages: face:get · face:pick · face:clear.</summary>
    internal sealed partial class MainForm
    {
        private static string FacePackFile => Path.Combine(Settings.Folder, "facepack.txt");

        private void FaceMessage(string message)
        {
            try
            {
                if (message == "face:pick") FacePick();
                else if (message == "face:clear") { try { if (File.Exists(FacePackFile)) File.Delete(FacePackFile); } catch (Exception) { } FaceReport(null); YLog.Write("[알림] 얼굴 팩 폴더 연결 끊음"); }
                else FaceReport(FaceCurrent());
            }
            catch (Exception e) { YLog.Write("[알림] 얼굴 팩 폴더: " + e.Message); }
        }

        private static string FaceCurrent()
        {
            try { if (File.Exists(FacePackFile)) { string p = File.ReadAllText(FacePackFile).Trim(); return p.Length > 0 ? p : null; } } catch (Exception) { }
            return null;
        }

        private void FacePick()
        {
            using (var d = new FolderBrowserDialog { Description = "선수 얼굴 팩 폴더를 고르세요 (예: D:\\FM 그래픽\\faces). 안쪽 폴더는 전부 같이 읽어요.", ShowNewFolderButton = false })
            {
                string now = FaceCurrent();
                if (now != null && Directory.Exists(now)) d.SelectedPath = now;
                if (d.ShowDialog(this) != DialogResult.OK || string.IsNullOrWhiteSpace(d.SelectedPath)) { FaceReport(now); return; }
                Directory.CreateDirectory(Settings.Folder);
                File.WriteAllText(FacePackFile, d.SelectedPath, new UTF8Encoding(false));
                YLog.Write("[알림] 얼굴 팩 폴더: " + d.SelectedPath);
                FaceReport(d.SelectedPath);
            }
        }

        /// <summary>Tells the page the folder and how many pictures / config.xml files it has. Counting walks the
        /// folder on a background thread (capped at 300,000 pictures), so a big pack never freezes the window.</summary>
        private void FaceReport(string path)
        {
            if (path == null) { FaceScript("{\"path\":null}"); return; }
            FaceScript("{\"path\":" + JsonText(path) + ",\"counting\":true,\"exists\":" + (Directory.Exists(path) ? "true" : "false") + "}");
            Task.Run(() =>
            {
                int pics = 0, xml = 0;
                try
                {
                    // A folder walk that skips folders it can't open and links (no EnumerationOptions on .NET Framework).
                    var stack = new System.Collections.Generic.Stack<string>(); stack.Push(path); int dirs = 0;
                    while (stack.Count > 0 && pics < 300000 && dirs++ < 20000)
                    {
                        string dir = stack.Pop();
                        try
                        {
                            foreach (var f in Directory.EnumerateFiles(dir))
                            {
                                string ext = Path.GetExtension(f).ToLowerInvariant();
                                if (ext == ".png" || ext == ".jpg" || ext == ".jpeg" || ext == ".webp") { if (++pics >= 300000) break; }
                                else if (Path.GetFileName(f).Equals("config.xml", StringComparison.OrdinalIgnoreCase)) xml++;
                            }
                            foreach (var sub in Directory.EnumerateDirectories(dir))
                                try { if ((File.GetAttributes(sub) & FileAttributes.ReparsePoint) == 0) stack.Push(sub); } catch (Exception) { }
                        }
                        catch (Exception) { }
                    }
                }
                catch (Exception) { }
                string json = "{\"path\":" + JsonText(path) + ",\"exists\":" + (Directory.Exists(path) ? "true" : "false") + ",\"pics\":" + pics + ",\"xml\":" + xml + "}";
                try { BeginInvoke((Action)(() => FaceScript(json))); } catch (Exception) { }
            });
        }

        private void FaceScript(string json)
        {
            try { if (_web != null && _web.CoreWebView2 != null) _web.CoreWebView2.ExecuteScriptAsync("window.__facePack&&window.__facePack(" + json + ");"); } catch (Exception) { }
        }

        private static string JsonText(string s)
        {
            var b = new StringBuilder("\"");
            foreach (char c in s)
            {
                if (c == '"' || c == '\\') b.Append('\\').Append(c);
                else if (c < 0x20 || c == '\u2028' || c == '\u2029' || c == '<') b.Append("\\u").Append(((int)c).ToString("x4"));
                else b.Append(c);
            }
            return b.Append('"').ToString();
        }
    }
}
