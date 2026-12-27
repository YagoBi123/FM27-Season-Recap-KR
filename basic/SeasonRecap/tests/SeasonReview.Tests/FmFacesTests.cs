using System;
using System.IO;
using Xunit;

namespace SeasonReview.Tests
{
    // The folder of FM's faces is one for the whole program, and every report read opens it too: these tests run on their own.
    [CollectionDefinition("fm-faces", DisableParallelization = true)]
    public class FmFacesCollection { }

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

        [Fact]
        public void AskedInOrderAndAManWithoutAFaceOnlyOnce()
        {
            var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            try
            {
                FmFaces.Root = root;
                FmFaces.Open("A", "2026-07-13");
                FmFaces.Want(new uint[] { 1, 2, 3 });
                FmFaces.Want(new uint[] { 3, 2 });          // the next read names them again: not twice in the line
                Assert.Equal(2u, FmFaces.Next(id => id != 1));   // 1 cannot be asked about yet: he waits at the back
                FmFaces.None(2);                            // FM has no face for 2 either
                Assert.Equal(3u, FmFaces.Next(id => true));
                FmFaces.Taken(3);
                Assert.Equal(1u, FmFaces.Next(id => true));
                Assert.Equal(0u, FmFaces.Next(id => true));
                FmFaces.Want(new uint[] { 2, 3 });
                Assert.False(FmFaces.Wants(2));
                Assert.Equal(3u, FmFaces.Next(id => true));   // only given up for now: asked again after the next read
                FmFaces.Open("B", "2026-07-13");
                Assert.Equal(0u, FmFaces.Next(id => true));
                FmFaces.Want(new uint[] { 2 });              // another save, another man
                Assert.Equal(2u, FmFaces.Next(id => true));
            }
            finally { FmFaces.Root = null; FmFaces.Open(null, null); try { Directory.Delete(root, true); } catch (IOException) { } }
        }

        [Fact]
        public void TheTestFileNamesMenAPackHasToo()
        {
            var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            try
            {
                Directory.CreateDirectory(root);
                Assert.Empty(FmFaces.TestIds(root));   // no file: nothing
                File.WriteAllText(Path.Combine(root, "test-ids.txt"), "7\nname\n\n9-11\n1-4294967295\n");
                Assert.Equal(500, FmFaces.TestIds(root).Count);
                File.WriteAllText(Path.Combine(root, "test-ids.txt"), "7\nname\n\n9-11\n5-x\n");
                Assert.Equal(new uint[] { 7, 9, 10, 11 }, FmFaces.TestIds(root));
                FmFaces.Root = root;
                FmFaces.Open("A", "2026-07-13");
                FmFaces.Want(new uint[] { 3 });
                Assert.Equal(7u, FmFaces.Next(id => true));   // before the others
            }
            finally { FmFaces.Open(null, null); FmFaces.Root = null; try { Directory.Delete(root, true); } catch (IOException) { } }
        }

        [Fact]
        public void TheOnesOnThePageFirstThenNewgensThenRealPlayers()
        {
            var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            try
            {
                FmFaces.Root = root;
                FmFaces.Open("A", "2026-07-13");
                FmFaces.Want(new uint[] { 12081410, 2002000001, 2002000002, 2002000003 });
                FmFaces.First(2002000003); FmFaces.First(2002000003);
                foreach (var id in new uint[] { 2002000003, 2002000001, 2002000002, 12081410 }) { Assert.Equal(id, FmFaces.Next(x => true)); FmFaces.Taken(id); }
                Assert.Equal(0u, FmFaces.Next(x => true));

                Assert.False(FmFaces.Other(12081410));        // a real player of another club: FM has no face for him
                Assert.True(FmFaces.Other(2002000009));
                Assert.Equal(0u, FmFaces.Next(x => false));   // the plugin never met him: let go, and not asked for again at once
                Assert.False(FmFaces.Wants(2002000009));
                Assert.False(FmFaces.Other(2002000009));
                FmFaces.Want(new uint[] { 2002000004 });      // one of ours whom nobody read yet stays in the line
                Assert.Equal(0u, FmFaces.Next(x => false));
                Assert.True(FmFaces.Wants(2002000004));
            }
            finally { FmFaces.Open(null, null); FmFaces.Root = null; try { Directory.Delete(root, true); } catch (IOException) { } }
        }

        [Fact]
        public void ThePageHearsWhichFacesCame()
        {
            var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            try
            {
                FmFaces.Root = root;
                FmFaces.Open("A", "2026-07-13");
                int n = System.Text.Json.JsonDocument.Parse(FmFaces.News(null)).RootElement.GetProperty("n").GetInt32();
                FmFaces.Want(new uint[] { 12081410, 2002000001, 2002000002 });
                Assert.Equal("{\"n\":" + n + ",\"ids\":[],\"left\":2}", FmFaces.News("/api/faces?n=" + n));   // the real player is not waited for
                FmFaces.Taken(2002000001);
                FmFaces.Save(FmFaces.Folder, 2002000001, ArtworkPixels.Png(new byte[4 * 4 * 4], 4, 4));
                Assert.Equal("{\"n\":" + (n + 1) + ",\"ids\":[2002000001],\"left\":1}", FmFaces.News("/api/faces?n=" + n));
                Assert.EndsWith("2002000001],\"left\":1}", FmFaces.News("/api/faces?n=99999"));   // FM was started again since
            }
            finally { FmFaces.Open(null, null); FmFaces.Root = null; try { Directory.Delete(root, true); } catch (IOException) { } }
        }
    }
}
