using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using Xunit;
using YagobiManager.Core;

namespace YagobiManager.Tests
{
    public class JsonTests
    {
        [Fact]
        public void ReadsNestedValues()
        {
            var node = Json.Parse("{\"a\":[1,2.5,{\"b\":\"x\\\"y\\u00e9\\n\"}],\"t\":true,\"n\":null}");
            var arr = Json.Arr(node, "a");
            Assert.Equal(3, arr.Count);
            Assert.Equal(2.5, (double)arr[1]);
            Assert.Equal("x\"yé\n", Json.Str(arr[2], "b"));
            Assert.True(Json.Bool(node, "t"));
            Assert.Null(Json.Str(node, "n"));
        }

        [Theory]
        [InlineData("")]
        [InlineData("{")]
        [InlineData("{\"a\":}")]
        [InlineData("[1,2")]
        [InlineData("\"open")]
        [InlineData("{} x")]
        public void RejectsBrokenInput(string text)
        {
            Assert.Throws<FormatException>(() => Json.Parse(text));
        }
    }

    public class ReleaseTests
    {
        private const string Sample = @"[
 {""tag_name"":""v5.18.1"",""name"":""v5.18.1 경기 중 화면"",""prerelease"":true,""draft"":false,""html_url"":""https://x/5181"",""published_at"":""2026-12-02T06:00:00Z"",
  ""body"":""## 새로 생긴 것\n- **경기 중 화면**: 팬 채팅\n- [링크](https://a) 비서\n![img](x.png)\n* 버그 수정"",
  ""assets"":[{""name"":""Yagobi-Setup-v5.18.1.exe"",""size"":14200000,""browser_download_url"":""https://x/setup.exe""},
              {""name"":""FM27-SeasonRecap-KR-AI-v5.18.1.zip"",""size"":6300000,""browser_download_url"":""https://x/ai.zip""}]},
 {""tag_name"":""v5.17.4"",""name"":""v5.17.4"",""prerelease"":false,""draft"":false,""body"":"""",""assets"":[{""name"":""FM27-SeasonRecap-Setup-v5.17.4.exe"",""size"":13771931,""browser_download_url"":""https://x/old.exe""}]},
 {""tag_name"":""v5.19.0"",""draft"":true,""assets"":[]},
 {""tag_name"":""nightly"",""assets"":[]}
]";

        [Fact]
        public void ParsesReleasesAndSkipsDraftsAndOddTags()
        {
            var list = Releases.Parse(Sample);
            Assert.Equal(new[] { "v5.18.1", "v5.17.4" }, list.Select(r => r.Tag));
            Assert.Equal(new Version(5, 18, 1), list[0].Version);
            Assert.Equal("Yagobi-Setup-v5.18.1.exe", list[0].SetupAsset.Name);
            Assert.Equal(14200000, list[0].SetupAsset.Size);
            Assert.Null(list[1].SetupAsset); // the old Inno setup is not the new program
            Assert.Equal(new DateTime(2026, 12, 2, 6, 0, 0, DateTimeKind.Utc), list[0].Published.ToUniversalTime());
        }

        [Fact]
        public void FixedLatestCopyIsNeverTheUpdateFile()
        {
            // latest-link-v1 (12-07): release.yml also uploads Yagobi-Setup.exe (no number) for the fixed
            // …/releases/latest/download/Yagobi-Setup.exe link. Updates must keep taking the numbered file, even when
            // GitHub lists the copy first.
            var list = Releases.Parse(@"[{""tag_name"":""v6.0.0"",""draft"":false,""assets"":[
              {""name"":""Yagobi-Setup.exe"",""size"":15000000,""browser_download_url"":""https://x/latest.exe""},
              {""name"":""Yagobi-Setup-v6.0.0.exe"",""size"":15000000,""browser_download_url"":""https://x/v600.exe""}]}]");
            Assert.Equal("Yagobi-Setup-v6.0.0.exe", list[0].SetupAsset.Name);
            Assert.False(Releases.SetupName.IsMatch("Yagobi-Setup.exe"));
        }

        [Fact]
        public void PicksLatestOrNewestPreview()
        {
            var list = Releases.Parse(Sample);
            Assert.Equal("v5.17.4", Releases.Pick(list, false, "v5.17.4").Tag);
            Assert.Equal("v5.17.4", Releases.Pick(list, false, null).Tag);
            Assert.Equal("v5.18.1", Releases.Pick(list, true, "v5.17.4").Tag);
            Assert.Equal("v5.18.1", Releases.Pick(list, false, "v5.18.1").Tag); // project marked it latest
            Assert.Null(Releases.Pick(new List<Release>(), false, null));
        }

        [Fact]
        public void HighlightsAreCleanBullets()
        {
            var h = Releases.Highlights("## 제목\n- **경기 중 화면**: 팬 채팅\n- [링크](https://a) 비서\n![img](x.png)\n* `버그` 수정\n- a\n- b", 3);
            Assert.Equal(new[] { "경기 중 화면: 팬 채팅", "링크 비서", "버그 수정", "그 밖에 2가지" }, h);
            Assert.Empty(Releases.Highlights(null, 3));
        }

        [Theory]
        [InlineData("v5.18.1", 5, 18, 1)]
        [InlineData("5.18", 5, 18, 0)]
        [InlineData("4.18.1.0", 4, 18, 1)]
        [InlineData("FM27-SeasonRecap-KR-AI-v5.17.4.zip", 5, 17, 4)]
        public void ParsesVersions(string text, int a, int b, int c)
        {
            Assert.Equal(new Version(a, b, c), Releases.ParseVersion(text));
        }

        [Fact]
        public void NoVersionInText() { Assert.Null(Releases.ParseVersion("latest")); }
    }

    public class GoDownTests   // mgr-fresh-v1
    {
        private static Version V(string s) => Releases.ParseVersion(s);
        private static Release R(string v, bool setup = true)
        {
            var r = new Release { Tag = "v" + v, Version = V(v) };
            if (setup) r.Assets.Add(new ReleaseAsset { Name = "Yagobi-Setup-v" + v + ".exe" });
            return r;
        }

        [Fact]
        public void OnlyAnOlderProgramGoesDown()
        {
            Assert.True(Releases.WouldGoDown(V("7.1.0"), V("7.1.1")));
            Assert.False(Releases.WouldGoDown(V("7.1.1"), V("7.1.1")));
            Assert.False(Releases.WouldGoDown(new Version(7, 1, 1), new Version(7, 1, 1, 0)));   // the DLL's four-part version is the same one
            Assert.False(Releases.WouldGoDown(V("7.1.1"), V("7.1.0")));
            Assert.False(Releases.WouldGoDown(V("7.1.1"), null));
            Assert.False(Releases.WouldGoDown(null, V("7.1.1")));
        }

        [Fact]
        public void HandsOverOnlyToAReleaseThatIsNotOlder()
        {
            Assert.Equal("v7.1.1", Releases.NotOlder(R("7.1.1"), V("7.1.1")).Tag);
            Assert.Equal("v7.2.0", Releases.NotOlder(R("7.2.0"), V("7.1.1")).Tag);
            Assert.Null(Releases.NotOlder(R("7.1.0"), V("7.1.1")));
            Assert.Null(Releases.NotOlder(R("7.1.1", false), V("7.1.1")));
            Assert.Null(Releases.NotOlder(null, V("7.1.1")));
        }
    }

    public class MarkerTests
    {
        [Theory]
        [InlineData("@@step build", "step", "build")]
        [InlineData("  @@wait firstrun-manual", "wait", "firstrun-manual")]
        [InlineData("@@wait-end", "wait", "end")]
        [InlineData("@@fail 빌드에 실패했습니다.", "fail", "빌드에 실패했습니다.")]
        [InlineData("게임 폴더  C:\\Games\\FM27", "text", null)]
        [InlineData("@@unknown x", "text", null)]
        public void ReadsMarkers(string line, string kind, string name)
        {
            var m = Markers.Read(line);
            Assert.Equal(kind, m.Kind);
            Assert.Equal(name, m.Name);
        }

        [Fact]
        public void ReadsCurlProgress()
        {
            var m = Markers.Read("##########################                       45.2%");
            Assert.Equal("percent", m.Kind);
            Assert.Equal(45.2, m.Percent, 1);
            Assert.Equal("percent", Markers.Read("######################################################################## 100.0%").Kind);
            Assert.Equal("text", Markers.Read("100% 끝났어요 그리고 이건 아주 긴 줄이라서 퍼센트로 읽으면 안 되는 문장입니다. 길이를 늘리기 위해 계속 씁니다. 계속 계속 계속 계속.").Kind);
            Assert.Equal("text", Markers.Read(null).Kind);
        }
    }

    public class CfgTests
    {
        [Fact]
        public void SetsExistingValueKeepingTheRest()
        {
            var lines = new List<string> { "[General]", "A = 1", "", "[Artwork]", "## comment", "LogoPackFolder = ", "Other = x", "", "[Live]", "Port = 27027" };
            var result = Cfg.Set(lines, "Artwork", "LogoPackFolder", @"D:\logos");
            Assert.Equal(@"LogoPackFolder = D:\logos", result[5]);
            Assert.Equal(lines.Count, result.Count);
            Assert.Equal(@"D:\logos", Cfg.Get(result, "Artwork", "LogoPackFolder"));
            Assert.Equal("27027", Cfg.Get(result, "Live", "Port"));
        }

        [Fact]
        public void AddsMissingKeyAtEndOfSection()
        {
            var lines = new List<string> { "[Artwork]", "Other = x", "", "[Live]", "Port = 1" };
            var result = Cfg.Set(lines, "Artwork", "LogoPackFolder", "L");
            Assert.Equal(new[] { "[Artwork]", "Other = x", "LogoPackFolder = L", "", "[Live]", "Port = 1" }, result);
        }

        [Fact]
        public void AddsMissingSection()
        {
            var result = Cfg.Set(new List<string>(), "Artwork", "LogoPackFolder", "L");
            Assert.Equal("L", Cfg.Get(result, "Artwork", "LogoPackFolder"));
            Assert.Null(Cfg.Get(result, "Live", "Port"));
        }
    }

    public class GameFolderTests : IDisposable
    {
        private readonly string _root = Path.Combine(Path.GetTempPath(), "ym-test-" + Guid.NewGuid().ToString("N"));

        public void Dispose() { try { Directory.Delete(_root, true); } catch (Exception) { } }

        [Fact]
        public void GamePassContentFolderIsFm27()
        {
            // gp-v1: X:\XboxGames\Football Manager 27\Content passes even when app.info has no product line
            string gp = Path.Combine(_root, "XboxGames", "Football Manager 27", "Content");
            string other = Path.Combine(_root, "XboxGames", "Some Other Game", "Content");
            foreach (var folder in new[] { gp, other })
            {
                Directory.CreateDirectory(Path.Combine(folder, "fm_Data", "il2cpp_data", "Metadata"));
                File.WriteAllText(Path.Combine(folder, "fm.exe"), "x");
                File.WriteAllText(Path.Combine(folder, "GameAssembly.dll"), "x");
                File.WriteAllText(Path.Combine(folder, "fm_Data", "il2cpp_data", "Metadata", "global-metadata.dat"), "x");
                File.WriteAllText(Path.Combine(folder, "fm_Data", "app.info"), "Sports Interactive\n\n");
            }
            Assert.True(Game.IsXboxFolder(gp));
            Assert.False(Game.IsXboxFolder(other));
            Assert.Null(Game.CheckFolder(gp));
            Assert.NotNull(Game.CheckFolder(other));
            File.WriteAllText(Path.Combine(gp, "fm_Data", "app.info"), "Sports Interactive\nFootball Manager 26\n");
            Assert.NotNull(Game.CheckFolder(gp));   // app.info still wins when it names another FM
        }

        private string MakeGame(string library, string dirName, string product = "Football Manager 27")
        {
            string apps = Path.Combine(library, "steamapps");
            string folder = Path.Combine(apps, "common", dirName);
            Directory.CreateDirectory(Path.Combine(folder, "fm_Data", "il2cpp_data", "Metadata"));
            File.WriteAllText(Path.Combine(folder, "fm.exe"), "x");
            File.WriteAllText(Path.Combine(folder, "GameAssembly.dll"), "x");
            File.WriteAllText(Path.Combine(folder, "fm_Data", "il2cpp_data", "Metadata", "global-metadata.dat"), "x");
            File.WriteAllText(Path.Combine(folder, "fm_Data", "app.info"), "Sports Interactive\n" + product + "\n");
            File.WriteAllText(Path.Combine(apps, "appmanifest_4530370.acf"), "\"AppState\"\n{\n\t\"installdir\"\t\t\"" + dirName + "\"\n}\n");
            return folder;
        }

        [Fact]
        public void FindsTheGameInASecondLibrary()
        {
            string steam = Path.Combine(_root, "Steam");
            string lib2 = Path.Combine(_root, "Games", "SteamLibrary");
            Directory.CreateDirectory(Path.Combine(steam, "steamapps"));
            File.WriteAllText(Path.Combine(steam, "steamapps", "libraryfolders.vdf"),
                "\"libraryfolders\"\n{\n \"0\" { \"path\" \"" + steam.Replace("\\", "\\\\") + "\" }\n \"1\" { \"path\" \"" + lib2.Replace("\\", "\\\\") + "\" }\n}\n");
            string game = MakeGame(lib2, "Football Manager 27");
            Assert.Equal(Path.GetFullPath(game), Game.FindSteamGame(new[] { steam }));
            Assert.Null(Game.CheckFolder(game));
        }

        [Fact]
        public void RejectsAnotherFootballManager()
        {
            string game = MakeGame(Path.Combine(_root, "lib"), "Football Manager 26", "Football Manager 26");
            Assert.Contains("Football Manager 26", Game.CheckFolder(game));
            Assert.Null(Game.FindSteamGame(new[] { Path.Combine(_root, "lib") }));
        }

        [Fact]
        public void RejectsFolderWithoutGameFiles()
        {
            Directory.CreateDirectory(_root);
            Assert.NotNull(Game.CheckFolder(_root));
            Assert.NotNull(Game.CheckFolder(Path.Combine(_root, "nope")));
            Assert.NotNull(Game.CheckFolder(null));
        }

        [Fact]
        public void FolderNameOrAppInfoMustSayFm27()
        {
            string named = MakeGame(Path.Combine(_root, "a"), "FM27", "");
            Assert.NotNull(Game.CheckFolder(named));
            Assert.Null(Game.CheckFolder(named, true));
            string byInfo = MakeGame(Path.Combine(_root, "b"), "Games FM");
            Assert.Null(Game.CheckFolder(byInfo));
            string byName = MakeGame(Path.Combine(_root, "c"), "Football Manager 27", "");
            Assert.Null(Game.CheckFolder(byName));
            Assert.True(Game.HasGameFiles(named));
        }

        [Fact]
        public void ListsOtherModsButNotOurs()
        {
            string game = MakeGame(Path.Combine(_root, "lib"), "FM27");
            string plugins = Path.Combine(game, "BepInEx", "plugins");
            foreach (var d in new[] { "SeasonRecapKR", "SeasonRecapAI", "UnityExplorer", "EmptyFolder" }) Directory.CreateDirectory(Path.Combine(plugins, d));
            File.WriteAllText(Path.Combine(plugins, "SeasonRecapKR", "SeasonRecapKR.dll"), "x");
            Directory.CreateDirectory(Path.Combine(plugins, "YagobiRecap")); File.WriteAllText(Path.Combine(plugins, "YagobiRecap", "YagobiRecap.dll"), "x");
            File.WriteAllText(Path.Combine(plugins, "UnityExplorer", "UnityExplorer.BIE.dll"), "x");
            File.WriteAllText(Path.Combine(plugins, "FMRealNames.dll"), "x");
            File.WriteAllText(Path.Combine(plugins, "SeasonReview.dll.off"), "x");
            Assert.Equal(new[] { "FMRealNames", "UnityExplorer" }, Game.OtherMods(game));
        }

        [Fact]
        public void ReadsLivePort()
        {
            string game = MakeGame(Path.Combine(_root, "lib"), "FM27");
            Assert.Equal(27027, Game.LivePort(game));
            Directory.CreateDirectory(Path.Combine(game, "BepInEx", "config"));
            File.WriteAllLines(Path.Combine(game, "BepInEx", "config", "fm27.seasonrecap.ko.ai.cfg"), new[] { "[Live]", "Port = 28100" });
            Assert.Equal(28100, Game.LivePort(game));
            File.WriteAllLines(Path.Combine(game, "BepInEx", "config", "fm27.seasonrecap.ko.ai.cfg"), new[] { "[Live]", "Port = 80" });
            Assert.Equal(27027, Game.LivePort(game));
        }

        [Fact]
        public void CountsLogoPictures()
        {
            string docs = Path.Combine(_root, "docs");
            string logos = Path.Combine(docs, "graphics", "logos", "clubs", "normal");
            Directory.CreateDirectory(logos);
            for (int i = 0; i < 5; i++) File.WriteAllText(Path.Combine(logos, i + ".png"), "x");
            File.WriteAllText(Path.Combine(logos, "config.xml"), "x");
            int n;
            Assert.Equal(Path.Combine(docs, "graphics", "logos"), Game.FindLogoPack(new[] { docs, Path.Combine(_root, "none") }, out n));
            Assert.Equal(5, n);
            Assert.Null(Game.FindLogoPack(new[] { Path.Combine(_root, "none") }, out n));
        }
    }

    public class HistoryTests : IDisposable
    {
        private readonly string _file = Path.Combine(Path.GetTempPath(), "ym-hist-" + Guid.NewGuid().ToString("N"), "history.txt");

        public void Dispose() { try { Directory.Delete(Path.GetDirectoryName(_file), true); } catch (Exception) { } }

        [Fact]
        public void KeepsNewestFirstAndDropsMissingCopies()
        {
            string copy = Path.Combine(Path.GetTempPath(), "ym-copy-" + Guid.NewGuid().ToString("N") + ".exe");
            File.WriteAllText(copy, "x");
            try
            {
                History.Add(_file, new HistoryEntry { When = new DateTime(2026, 12, 1, 10, 0, 0), Version = "5.17.4", Edition = Edition.Ai, Action = "설치", SetupCopy = copy });
                History.Add(_file, new HistoryEntry { When = new DateTime(2026, 12, 2, 10, 0, 0), Version = "5.18.1", Edition = Edition.Basic, Action = "업데이트", SetupCopy = "C:\\gone.exe" });
                var list = History.Load(_file);
                Assert.Equal(new[] { "5.18.1", "5.17.4" }, list.Select(e => e.Version));
                Assert.Null(list[0].SetupCopy);
                Assert.Equal(copy, list[1].SetupCopy);
                Assert.Equal(Edition.Ai, list[1].Edition);
                Assert.Empty(History.Load(_file + ".missing"));
            }
            finally { File.Delete(copy); }
        }

        [Fact]
        public void KeepsAtMostFortyLines()
        {
            for (int i = 0; i < 45; i++)
                History.Add(_file, new HistoryEntry { When = new DateTime(2026, 1, 1).AddHours(i), Version = "1.0." + i, Action = "설치" });
            Assert.Equal(40, History.Load(_file).Count);
            Assert.Equal("1.0.44", History.Load(_file)[0].Version);
        }
    }
}

namespace YagobiManager.Tests
{
    public class LineSplitterTests
    {
        private static List<string> Run(params string[] chunks)
        {
            var s = new LineSplitter();
            var all = new List<string>();
            foreach (var c in chunks) all.AddRange(s.Feed(c.ToCharArray(), c.Length));
            var last = s.Flush();
            if (last != null) all.Add(last);
            return all;
        }

        [Fact]
        public void SplitsOnCrLfAndLoneCr()
        {
            Assert.Equal(new[] { "a", "b", "###  10.0%", "#####  20.5%", "c" }, Run("a\r\nb\n###  10.0%\r#####  20.5%\rc"));
        }

        [Fact]
        public void CrLfAcrossChunksIsOneBreak()
        {
            Assert.Equal(new[] { "one", "two" }, Run("one\r", "\ntwo"));
        }

        [Fact]
        public void EmptyAndEndless()
        {
            Assert.Empty(Run(""));
            Assert.Equal(new[] { "", "x" }, Run("\nx"));
            Assert.Equal(4000, Run(new string('#', 9000))[0].Length);
        }
    }

    // FM코리아 12-04: the uninstaller removes our DLLs wherever they sit under plugins, and nothing else.
    public class ModFileTests
    {
        [Theory]
        [InlineData("YagobiRecap.dll", true)]
        [InlineData("YagobiRecapAI.dll.off", true)]
        [InlineData("YagobiRecapHelper.dll", false)]
        [InlineData("SeasonRecapAI.dll", true)]
        [InlineData("SeasonRecapKR.dll", true)]
        [InlineData("SeasonRecapKR.dll.off", true)]
        [InlineData("seasonrecapai.dll.bak-20261202-201549", true)]
        [InlineData("SeasonRecapAI.dll.bak19", true)]
        [InlineData("StbImageSharp.dll", false)]
        [InlineData("FanChat.dll", false)]
        [InlineData("SeasonRecapAIHelper.dll", false)]
        [InlineData("", false)]
        public void OnlyOurDlls(string name, bool ours) => Assert.Equal(ours, Game.IsOurModFile(name));
    }

    // hot-v1: the plugin dll is the loader in both editions; the 야고비 version is the core's (waiting one first, unless marked bad).
    public class HotCoreVersionTests
    {
        private static string Plugin(params (string name, string text)[] files)
        {
            string root = Path.Combine(Path.GetTempPath(), "yhv-" + Guid.NewGuid().ToString("N"));
            foreach (var (name, text) in files)
            {
                string f = Path.Combine(root, "core", name);
                Directory.CreateDirectory(Path.GetDirectoryName(f));
                File.WriteAllText(f, text);
            }
            return root;
        }

        [Fact] public void NoLoader() => Assert.Null(Game.HotCoreVersion(Plugin()));

        [Fact]
        public void Current() => Assert.Equal("6.0.1", Game.HotCoreVersion(Plugin(("current.txt", "6.0.1"), ("6.0.1/YagobiCore.bin", "x"), ("6.0.1/version.txt", "6.0.1\n"))));

        [Fact]
        public void WaitingWins() => Assert.Equal("6.0.2", Game.HotCoreVersion(Plugin(("current.txt", "6.0.1"), ("6.0.1/YagobiCore.bin", "x"), ("next.txt", "6.0.2"), ("6.0.2/YagobiCore.bin", "x"), ("6.0.2/version.txt", "6.0.2"))));

        [Fact]
        public void BadWaitingIgnored() => Assert.Equal("6.0.1", Game.HotCoreVersion(Plugin(("current.txt", "6.0.1"), ("6.0.1/YagobiCore.bin", "x"), ("next.txt", "6.0.2"), ("6.0.2/YagobiCore.bin", "x"), ("bad.txt", "6.0.2\n"))));

        [Fact]
        public void MissingCoreFileIgnored() => Assert.Null(Game.HotCoreVersion(Plugin(("current.txt", "6.0.1"))));

        [Theory]
        [InlineData(Edition.Ai, "YagobiRecapAI")]
        [InlineData(Edition.Basic, "YagobiRecap")]
        public void InstalledEditionReadsCore(Edition edition, string name)
        {
            string game = Path.Combine(Path.GetTempPath(), "yhg-" + Guid.NewGuid().ToString("N"));
            string plugin = Path.Combine(game, "BepInEx", "plugins", name);
            Directory.CreateDirectory(Path.Combine(plugin, "core", "6.0.3"));
            File.WriteAllText(Path.Combine(plugin, name + ".dll"), "loader");
            File.WriteAllText(Path.Combine(plugin, "core", "current.txt"), "6.0.3");
            File.WriteAllText(Path.Combine(plugin, "core", "6.0.3", "YagobiCore.bin"), "x");
            Assert.Equal(edition, Game.InstalledEdition(game, out var v));
            Assert.Equal("6.0.3", v?.ToString(3));
            Assert.True(Game.HasHotLoader(game, edition));
            Assert.False(Game.HasHotLoader(game, edition == Edition.Ai ? Edition.Basic : Edition.Ai));
        }
    }

    // name-v1: 야고비's own names, and "MOTTA Season Recap KR", a mod of its own in the folder 야고비 used before.
    public class NewNameTests
    {
        private readonly string _game = Path.Combine(Path.GetTempPath(), "ynn-" + Guid.NewGuid().ToString("N"));
        private string Plug(params string[] p) => Path.Combine(new[] { _game, "BepInEx", "plugins" }.Concat(p).ToArray());
        private string Conf(string n) => Path.Combine(_game, "BepInEx", "config", n);
        private static void Put(string file, string text) { Directory.CreateDirectory(Path.GetDirectoryName(file)); File.WriteAllText(file, text); }
        private const string Motta = "MZ [MOTTA Season Recap KR 2.0.0]";
        private static readonly string Wide = "MZ " + string.Join("\0", "MOTTA Season Recap KR".ToCharArray());

        [Theory]
        [InlineData("SeasonRecapAI", Edition.Ai)]
        [InlineData("SeasonRecapKR", Edition.Basic)]
        public void AnInstallFromBeforeIsStillFound(string name, Edition edition)
        {
            Put(Plug(name, name + ".dll"), "MZ YagobiLoader"); Put(Plug(name, "core", "current.txt"), "7.11.3");
            Put(Plug(name, "core", "7.11.3", "YagobiCore.bin"), "x"); Put(Plug(name, "core", "7.11.3", "version.txt"), "7.11.3");
            Assert.Equal(edition, Game.InstalledEdition(_game, out var v)); Assert.Equal("7.11.3", v?.ToString(3));
            Assert.False(Game.HasHotLoader(_game, edition));   // FM27 has to close once for the move
        }

        [Fact]
        public void TheNewNameWins()
        {
            Put(Plug("SeasonRecapAI", "SeasonRecapAI.dll"), "MZ YagobiLoader"); Put(Plug("YagobiRecap", "YagobiRecap.dll"), "MZ");
            Assert.Equal(Edition.Basic, Game.InstalledEdition(_game, out _));
            File.Move(Plug("YagobiRecap", "YagobiRecap.dll"), Plug("YagobiRecap", "YagobiRecap.dll.off"));   // gone back to an old version
            Assert.Equal(Edition.Ai, Game.InstalledEdition(_game, out _));
        }

        [Fact]
        public void TheOtherModAloneIsNotOurs()
        {
            Put(Plug("SeasonRecapKR", "SeasonRecapKR.dll"), Motta); Put(Plug("SeasonRecapKR", "StbImageSharp.dll"), "x");
            Assert.Equal(Edition.None, Game.InstalledEdition(_game, out _));
            Assert.True(Game.HasOtherMod(_game)); Assert.Equal(new[] { "MOTTA Season Recap KR" }, Game.OtherMods(_game));
            Assert.False(Game.IsOurModPath(Plug("SeasonRecapKR", "SeasonRecapKR.dll")));
            File.WriteAllText(Plug("SeasonRecapKR", "SeasonRecapKR.dll"), Wide, System.Text.Encoding.Latin1); Assert.True(Game.HasOtherMod(_game));
        }

        [Fact]
        public void OverwrittenByTheOtherModStillGetsTheUpdate()
        {
            Put(Plug("SeasonRecapKR", "SeasonRecapKR.dll"), Motta); Put(Plug("SeasonRecapKR", "core", "current.txt"), "7.11.1");
            Assert.Equal(Edition.Basic, Game.InstalledEdition(_game, out var v)); Assert.Null(v);   // no version: never "already the newest"
            Put(Plug("SeasonRecapKR", Editions.RecapMarker), "x"); Assert.Equal(Edition.Recap, Game.InstalledEdition(_game, out _));
            Put(Plug("YagobiRecap", "YagobiRecap.dll"), "MZ"); Assert.Equal(Edition.Basic, Game.InstalledEdition(_game, out _));
        }

        [Fact]
        public void RemovingTakesOnlyOurSettings()
        {
            foreach (var n in new[] { "yagobi.recap.cfg", "yagobi.recap.ai.live-form.json", "fm27.seasonrecap.ko.cfg", "fm27.seasonrecap.ko.ai.cfg", "com.other.cfg" }) Put(Conf(n), "x");
            string[] Names() => Game.OurConfigFiles(_game).Select(Path.GetFileName).OrderBy(x => x, StringComparer.Ordinal).ToArray();
            Assert.Equal(new[] { "fm27.seasonrecap.ko.ai.cfg", "fm27.seasonrecap.ko.cfg", "yagobi.recap.ai.live-form.json", "yagobi.recap.cfg" }, Names());
            Put(Conf("fm27.seasonrecap.updater.cfg"), "Enabled = true");   // the other mod's updater
            Assert.Equal(new[] { "fm27.seasonrecap.ko.ai.cfg", "yagobi.recap.ai.live-form.json", "yagobi.recap.cfg" }, Names());
            Assert.DoesNotContain("SeasonReviews-KO", Game.ReportFolders(true)); Assert.Contains("SeasonReviews-KO", Game.ReportFolders(false));
        }
    }
}
