using System;
using System.ComponentModel;
using System.IO;
using System.Linq;
using System.Net;
using System.Text;
using System.Threading.Tasks;
using YagobiManager.Core;

namespace YagobiManager.Engine
{
    internal sealed class UpdateCheck
    {
        public Release Offered;     // the release to offer (latest, or newest preview when asked), null when the check failed
        public string Error;
    }

    /// <summary>Asks GitHub for the releases and downloads a newer setup program.</summary>
    internal static class Updates
    {
        private static WebClient Client()
        {
            try { ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12; } catch (Exception) { }
            var c = new WebClient { Encoding = Encoding.UTF8 };
            c.Headers[HttpRequestHeader.UserAgent] = "Yagobi-Setup";
            c.Headers[HttpRequestHeader.Accept] = "application/vnd.github+json";
            return c;
        }

        public static async Task<UpdateCheck> CheckAsync(bool previews)
        {
            var result = new UpdateCheck();
            try
            {
                string json, latestTag = null;
                using (var c = Client()) json = await c.DownloadStringTaskAsync(new Uri(Releases.Api));
                try
                {
                    using (var c = Client())
                        latestTag = Json.Str(Json.Parse(await c.DownloadStringTaskAsync(new Uri("https://api.github.com/repos/" + Releases.Repository + "/releases/latest"))), "tag_name");
                }
                catch (Exception) { }
                result.Offered = Releases.Pick(Releases.Parse(json), previews, latestTag);
                if (result.Offered == null) result.Error = "릴리스를 찾지 못했어요";
            }
            catch (WebException e) { result.Error = "인터넷 연결을 확인해 주세요 (" + e.Status + ")"; }
            catch (Exception e) { result.Error = e.Message; }
            return result;
        }

        /// <summary>Downloads the release's Yagobi-Setup-vX.exe to the versions folder; returns its path.</summary>
        public static async Task<string> DownloadSetupAsync(Release release, Action<int> progress)
        {
            var asset = release.SetupAsset;
            if (asset == null) throw new InvalidOperationException("이 릴리스에는 새 설치 프로그램이 없어요. 릴리스 페이지에서 받아 주세요.");
            string folder = Path.Combine(History.Folder, "versions");
            Directory.CreateDirectory(folder);
            string target = Path.Combine(folder, asset.Name);
            string part = target + ".part";
            using (var c = Client())
            {
                c.DownloadProgressChanged += (s, e) => { try { progress?.Invoke(e.ProgressPercentage); } catch (Exception) { } };
                await c.DownloadFileTaskAsync(new Uri(asset.Url), part);
            }
            var size = new FileInfo(part).Length;
            if (asset.Size > 0 && size != asset.Size) { Shell.TryDelete(part); throw new IOException("받은 파일 크기가 달라요. 다시 시도해 주세요."); }
            if (size < 100000) { Shell.TryDelete(part); throw new IOException("받은 파일이 온전하지 않아요."); }
            Shell.TryDelete(target);
            File.Move(part, target);
            return target;
        }
    }
}
