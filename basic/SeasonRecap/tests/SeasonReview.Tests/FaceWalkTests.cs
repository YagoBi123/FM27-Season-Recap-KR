using System;
using System.IO;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>face-walk-v1 (GitHub #231): Korean pack folder names count as face folders, logo / kit trees are not
    /// walked while looking for faces and never give a face by file name.</summary>
    public class FaceWalkTests
    {
        [Fact]
        public void KoreanPackNamesAreFaceFoldersAndLogoTreesAreSkipped()
        {
            var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            var graphics = Path.Combine(root, "graphics");
            try
            {
                Directory.CreateDirectory(Path.Combine(graphics, "건조 페이스팩 2027", "01_Update"));
                Directory.CreateDirectory(Path.Combine(graphics, "Gunzo Cutout"));
                Directory.CreateDirectory(Path.Combine(graphics, "logos", "clubs"));
                Directory.CreateDirectory(Path.Combine(graphics, "Kits", "players"));
                Directory.CreateDirectory(Path.Combine(graphics, "Logo Megapack 27", "faces"));
                File.WriteAllBytes(Path.Combine(graphics, "Logo Megapack 27", "faces", "2000555.png"), new byte[] { 1 });
                File.WriteAllBytes(Path.Combine(graphics, "건조 페이스팩 2027", "01_Update", "2000111.png"), new byte[] { 1 });
                File.WriteAllBytes(Path.Combine(graphics, "Gunzo Cutout", "2000222.png"), new byte[] { 1 });
                File.WriteAllBytes(Path.Combine(graphics, "logos", "clubs", "2000333.png"), new byte[] { 1 });
                File.WriteAllBytes(Path.Combine(graphics, "Kits", "players", "2000444.png"), new byte[] { 1 });
                var found = TrophyPack.LocateFaces(new uint[] { 2000111, 2000222, 2000333, 2000444, 2000555 }, new[] { root });
                Assert.Equal(3, found.Count);
                Assert.EndsWith("2000555.png", found[2000555]);
                Assert.EndsWith("2000111.png", found[2000111]);
                Assert.EndsWith("2000222.png", found[2000222]);
                Assert.False(found.ContainsKey(2000333));
                Assert.False(found.ContainsKey(2000444));
            }
            finally { try { Directory.Delete(root, true); } catch (IOException) { } }
        }
    }
}
