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

        /// <summary>face-mix-v1: a newgen picture of an older FM with a real player's number is not that player.</summary>
        [Fact]
        public void ANewgenPictureIsNeverARealPlayersFace()
        {
            var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            try
            {
                string cut = Path.Combine(root, "graphics", "faces", "A_Cutout"), made = Path.Combine(root, "graphics", "faces", "Z_Newgen");
                Directory.CreateDirectory(cut); Directory.CreateDirectory(made);
                File.WriteAllBytes(Path.Combine(cut, "2000151868.png"), new byte[] { 1 });
                foreach (var name in new[] { "r-2000151868.png", "r-2000151869.png", "r-2002054321.png", "face1.png" }) File.WriteAllBytes(Path.Combine(made, name), new byte[] { 1 });
                File.WriteAllText(Path.Combine(made, "config.xml"),
                    "<record><list id=\"maps\"><record from=\"face1\" to=\"graphics/pictures/person/r-2000151868/portrait\"/><record from=\"face1\" to=\"graphics/pictures/person/r-2002054322/portrait\"/></list></record>");
                var found = TrophyPack.LocateFaces(new uint[] { 2000151868, 2000151869, 2002054321, 2002054322 }, new[] { root });
                Assert.Equal(Path.Combine(cut, "2000151868.png"), found[2000151868]);
                Assert.False(found.ContainsKey(2000151869));
                Assert.EndsWith("r-2002054321.png", found[2002054321]);
                Assert.EndsWith("face1.png", found[2002054322]);
            }
            finally { try { Directory.Delete(root, true); } catch (IOException) { } }
        }

        /// <summary>pack-link-v1: packs on another drive, linked into the graphics folder.</summary>
        [Fact]
        public void ALinkedPackIsReadAndACircleIsNot()
        {
            var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            try
            {
                string graphics = Path.Combine(root, "fm", "graphics"), far = Path.Combine(root, "d", "faces");
                Directory.CreateDirectory(graphics); Directory.CreateDirectory(far);
                File.WriteAllBytes(Path.Combine(far, "777.png"), new byte[] { 1 });
                try { Directory.CreateSymbolicLink(Path.Combine(graphics, "faces"), far); Directory.CreateSymbolicLink(Path.Combine(graphics, "round"), graphics); }
                catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return; }   // Windows without the right to make links
                var found = TrophyPack.LocateFaces(new uint[] { 777, 778 }, new[] { Path.Combine(root, "fm") });
                Assert.Single(found);
                Assert.EndsWith("777.png", found[777]);
            }
            finally { try { Directory.Delete(root, true); } catch (IOException) { } }
        }
    }
}
