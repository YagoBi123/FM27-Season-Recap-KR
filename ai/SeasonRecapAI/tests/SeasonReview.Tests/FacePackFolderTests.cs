using System;
using System.IO;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>face-dir-v1: a face pack folder picked by hand (another drive) is read like the FM27 graphics folder:
    /// nested config.xml with names that are not the person's ID, r- regen names, and plain ID file names.</summary>
    public class FacePackFolderTests
    {
        [Fact]
        public void APickedFacePackFolderFindsMappedRegenAndPlainFaces()
        {
            var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            var pack = Path.Combine(root, "D_Pack");
            try
            {
                Directory.CreateDirectory(Path.Combine(pack, "01_Cutout"));
                Directory.CreateDirectory(Path.Combine(pack, "99_Newgen"));
                File.WriteAllText(Path.Combine(pack, "01_Cutout", "config.xml"),
                    "<record>\n<list id=\"maps\">\n<record from=\"custom_son\" to=\"graphics/pictures/person/20001234/portrait\"/>\n</list>\n</record>\n");
                File.WriteAllBytes(Path.Combine(pack, "01_Cutout", "custom_son.png"), new byte[] { 1 });
                File.WriteAllBytes(Path.Combine(pack, "99_Newgen", "r-2002054321.png"), new byte[] { 1 });
                File.WriteAllBytes(Path.Combine(pack, "777.png"), new byte[] { 1 });
                var ids = new uint[] { 20001234, 2002054321, 777 };

                Assert.Empty(TrophyPack.LocateFaces(ids, Array.Empty<string>()));
                var found = TrophyPack.LocateFaces(ids, Array.Empty<string>(), facePack: Path.Combine(root, "missing") + ";" + pack);
                Assert.Equal(3, found.Count);
                Assert.EndsWith("custom_son.png", found[20001234]);
                Assert.EndsWith("r-2002054321.png", found[2002054321]);
                Assert.EndsWith("777.png", found[777]);
                Assert.Equal(new[] { pack }, TrophyPack.FacePackRoots(" ; " + pack + " ;" + Path.Combine(root, "missing")).ToArray());
            }
            finally { try { Directory.Delete(root, true); } catch (IOException) { } }
        }
    }
}
