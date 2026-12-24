using System;
using System.IO;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>fm-face-v2: FM's own faces are kept per save and used only for the players no face pack has.</summary>
    [Collection("fm-faces")]
    public class FmFacesTests
    {
        [Fact]
        public void FacesAreKeptPerSaveAndOnlyForTheMissing()
        {
            var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            try
            {
                FmFaces.Open("A", "2026-07-13");
                Assert.False(FmFaces.Any);   // off without a root
                FmFaces.Root = root;
                FmFaces.Open("A", "2026-07-13");
                Assert.False(FmFaces.Any);   // nobody missing: nothing to look for
                FmFaces.Want(new uint[] { 2002134493, 2000331706 });
                Assert.True(FmFaces.Wants(2002134493));
                Assert.False(FmFaces.Wants(2000538270));

                FmFaces.Taken(2002134493);
                FmFaces.Save(FmFaces.Folder, 2002134493, ArtworkPixels.Png(new byte[4 * 4 * 4], 4, 4));
                Assert.NotNull(FmFaces.Image(2002134493));
                Assert.Null(FmFaces.Image(2000331706));
                FmFaces.Want(new uint[] { 2002134493 });
                Assert.False(FmFaces.Wants(2002134493));

                FmFaces.Open("B", "2026-07-13");   // the same newgen ID is somebody else in another save
                Assert.Null(FmFaces.Image(2002134493));
                Assert.False(FmFaces.Any);
                FmFaces.Open("A", "2026-07-13");
                Assert.NotNull(FmFaces.Image(2002134493));
            }
            finally { FmFaces.Root = null; FmFaces.Open(null, null); try { Directory.Delete(root, true); } catch (IOException) { } }
        }
    }
}
