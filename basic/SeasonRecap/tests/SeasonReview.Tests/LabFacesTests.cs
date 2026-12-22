using System;
using System.IO;
using System.Threading;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>lab-face-v1: faces of players outside our squad are found on request, off the caller's thread,
    /// and a player with no picture stays out of the answer.</summary>
    public class LabFacesTests
    {
        // 1x1 PNG
        private static readonly byte[] Png = Convert.FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==");

        [Fact]
        public void AnotherClubsPlayerIsFoundInThePickedPackOnRequest()
        {
            var pack = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            try
            {
                Directory.CreateDirectory(pack);
                File.WriteAllBytes(Path.Combine(pack, "91000123.png"), Png);
                LabFaces.Folders = new ArtworkFolders(Array.Empty<string>(), null, null, pack);

                Assert.Null(LabFaces.Png(91000123));   // never asked for: nothing is read
                Assert.Equal("{\"have\":[],\"busy\":true}", LabFaces.Ask("/api/lab/faces?ids=91000123,91000999,x,0"));
                string answer = null;
                for (int i = 0; i < 100; i++)
                {
                    Thread.Sleep(100);
                    answer = LabFaces.Ask("/api/lab/faces?ids=91000123,91000999");
                    if (answer.EndsWith("false}", StringComparison.Ordinal)) break;
                }
                Assert.Equal("{\"have\":[91000123],\"busy\":false}", answer);
                Assert.NotNull(LabFaces.Png(91000123));
                Assert.Null(LabFaces.Png(91000999));
            }
            finally { LabFaces.Folders = null; try { Directory.Delete(pack, true); } catch (IOException) { } }
        }
    }
}
