using System;
using System.IO;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>logo-loose-v1 (GitHub #391): with the whole 'graphics' folder picked as the logo folder, a face pack
    /// inside it gives no club logo, while the logo folders next to it still do.</summary>
    public class LogoLooseTests
    {
        [Fact]
        public void AFacePackInsideThePickedFolderGivesNoLogo()
        {
            var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            var graphics = Path.Combine(root, "graphics");
            void Put(params string[] parts)
            {
                var file = Path.Combine(graphics, Path.Combine(parts));
                Directory.CreateDirectory(Path.GetDirectoryName(file));
                File.WriteAllBytes(file, new byte[] { 1 });
            }
            try
            {
                Put("DF11 Faces", "1001.png");
                Put("faces", "1002.png");
                Put("logos", "clubs", "1002.png");
                Put("my badges", "1003.png");
                var found = TrophyPack.LocateCrests(new uint[] { 1001, 1002, 1003 }, new[] { root }, graphics);
                Assert.False(found.ContainsKey(1001));
                Assert.Contains("logos", found[1002]);
                Assert.Contains("my badges", found[1003]);
            }
            finally { try { Directory.Delete(root, true); } catch (IOException) { } }
        }
    }
}
