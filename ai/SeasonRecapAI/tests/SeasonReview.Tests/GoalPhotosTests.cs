using System;
using System.IO;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>goal-photo-v1: FM's own screen at our goals, one folder per save.</summary>
    [Collection("fm-faces")]
    public class GoalPhotosTests
    {
        private static byte[] Picture(int w, int h)
        {
            var rows = new byte[w * h * 4];
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                {
                    int i = (y * w + x) * 4;
                    rows[i] = (byte)(x * 255 / w); rows[i + 1] = (byte)(y * 255 / h); rows[i + 2] = (byte)((x / 9 + y / 7) % 2 * 180); rows[i + 3] = 255;
                }
            return rows;
        }

        [Theory]
        [InlineData(64, 48, false)]
        [InlineData(150, 91, true)]   // sides that are no multiple of 16
        public void TheJpegLooksLikeThePicture(int w, int h, bool flip)
        {
            var rows = Picture(w, h);
            var jpg = JpegWriter.Encode(rows, w, h, 92, flip);
            var back = StbImageSharp.ImageResult.FromMemory(jpg, StbImageSharp.ColorComponents.RedGreenBlueAlpha);
            Assert.Equal((w, h), (back.Width, back.Height));
            double off = 0;
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                    off += Math.Abs(back.Data[(y * w + x) * 4 + 1] - rows[((flip ? h - 1 - y : y) * w + x) * 4 + 1]);
            Assert.True(off / (w * h) < 12, "green is off by " + off / (w * h));
        }

        /// <summary>photo-card-v1: a picture that became a card outlives the oldest-first clean-up.</summary>
        [Fact]
        public void ACardsPictureStaysWhenTheOldestGo()
        {
            var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            try
            {
                FmFaces.Root = root; FmFaces.Open("B", "2026-07-13"); GoalPhotos.Root = root;
                string card = GoalPhotos.Name("H|A|2027-04-18", "r", "h", "2", "1", "55:12"), loose = GoalPhotos.Name("H|A|2027-04-18", "r", "h", "3", "1", "60:12"), last = GoalPhotos.Name("H|A|2027-04-25", "r", "h", "1", "0", "5:12");
                Assert.True(GoalPhotos.Save(card, Picture(160, 90), 160, 90) > 0); Assert.True(GoalPhotos.Save(loose, Picture(160, 90), 160, 90) > 0);
                Assert.False(GoalPhotos.Hold(null)); Assert.False(GoalPhotos.Hold("../../windows/win.ini\nx.jpg"));
                Assert.True(GoalPhotos.Hold("../" + card + "\n" + card + "\r\n"));
                string folder = Path.Combine(root, card.Split('/')[0]);
                Assert.Equal(new[] { card.Split('/')[1] }, File.ReadAllLines(Path.Combine(folder, "cards.txt")));
                foreach (var f in Directory.GetFiles(folder, "*.jpg")) File.SetLastWriteTimeUtc(f, new DateTime(2020, 1, 1));
                for (int i = 0; i < GoalPhotos.Keep; i++) File.WriteAllBytes(Path.Combine(folder, "20270501-1-" + i.ToString("x8") + ".jpg"), new byte[1]);
                Assert.True(GoalPhotos.Save(last, Picture(160, 90), 160, 90) > 0);
                Assert.NotNull(GoalPhotos.Read(card)); Assert.Null(GoalPhotos.Read(loose)); Assert.NotNull(GoalPhotos.Read(last));
            }
            finally { GoalPhotos.Root = null; FmFaces.Root = null; if (Directory.Exists(root)) Directory.Delete(root, true); }
        }

        /// <summary>goal-film-v1: the pictures wait for the page's mp4, which takes their place; a goal called off loses both.</summary>
        [Fact]
        public void AFilmBecomesAnMp4AndGoesWithItsGoal()
        {
            var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            try
            {
                FmFaces.Root = root; FmFaces.Open("C", "2026-07-13"); GoalPhotos.Root = root; GoalPhotos.NewMatch();
                string name = GoalPhotos.Name("H|A|2027-04-18", "r", "h", "2", "1", "55:12");
                var film = Enumerable.Range(0, 12).Select(i => (i * 70, JpegWriter.Encode(Picture(64, 36), 64, 36, 82, true))).ToList();
                var mp4 = new byte[2000]; "ftyp"u8.ToArray().CopyTo(mp4, 4);
                Assert.False(GoalPhotos.SaveMovie(name, mp4));   // no pictures of that goal here
                Assert.Equal(0, GoalPhotos.SaveFilm("../x.jpg", film, 64, 36, 500));
                GoalPhotos.Note(name, 2);
                Assert.True(GoalPhotos.SaveFilm(name, film, 64, 36, 500) > 0);
                var raw = GoalPhotos.Film(name, out bool movie);
                Assert.False(movie); Assert.Equal("YGF1", System.Text.Encoding.ASCII.GetString(raw, 0, 4)); Assert.Equal((12, 64, 36, 500, 0), (BitConverter.ToInt32(raw, 4), BitConverter.ToInt32(raw, 8), BitConverter.ToInt32(raw, 12), BitConverter.ToInt32(raw, 16), BitConverter.ToInt32(raw, 20)));
                Assert.False(GoalPhotos.SaveMovie(name, new byte[2000]));
                Assert.True(GoalPhotos.SaveMovie(name, mp4));
                Assert.Equal(mp4, GoalPhotos.Film(name, out movie)); Assert.True(movie);
                Assert.Empty(Directory.GetFiles(root, "*.film", SearchOption.AllDirectories));
                GoalPhotos.CallOff(1);
                Assert.Null(GoalPhotos.Film(name, out _));
                Assert.Equal(0, GoalPhotos.SaveFilm(name, film, 64, 36, 500));   // called off while it was being written
            }
            finally { GoalPhotos.NewMatch(); GoalPhotos.Root = null; FmFaces.Root = null; if (Directory.Exists(root)) Directory.Delete(root, true); }
        }

        [Fact]
        public void ABodyThatIsNoTextComesWholeOrNotAtAll()
        {
            var all = Enumerable.Range(0, 5000).Select(i => (byte)(i * 7)).ToArray();
            Assert.Equal(all, GoalPhotos.ReadData(new MemoryStream(all, 100, 4900), all.Take(100).ToArray(), 5000));
            Assert.Null(GoalPhotos.ReadData(new MemoryStream(all, 100, 4000), all.Take(100).ToArray(), 5000));
        }

        [Fact]
        public void PicturesAreKeptPerSaveAndOnlyOurNamesAreRead()
        {
            var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            try
            {
                GoalPhotos.Root = null; FmFaces.Root = root; FmFaces.Open("A", "2026-07-13");
                Assert.Null(GoalPhotos.Name("H|A|2027-04-18", "r", "h", "2", "1", "55:12"));
                GoalPhotos.Root = root;
                string one = GoalPhotos.Name("H|A|2027-04-18", "r", "h", "2", "1", "55:12"), two = GoalPhotos.Name("H|A|2027-04-18", "r", "h", "3", "1", "55:40");
                Assert.NotEqual(one, two);
                Assert.Contains("/20270418-55-", one);
                Assert.True(GoalPhotos.Save(one, Picture(160, 90), 160, 90) > 500);
                Assert.NotNull(GoalPhotos.Read(one));
                Assert.Null(GoalPhotos.Read(two));
                Assert.Equal(0, GoalPhotos.Save(two, new byte[160 * 90 * 4], 160, 90));   // a black screen is no picture
                GoalPhotos.NewMatch(); Assert.Null(GoalPhotos.Best(1));
                GoalPhotos.Note(one, 2); GoalPhotos.Note(two, 3);
                Assert.Equal(one, GoalPhotos.Best(1));   // the winner; the second has no file
                Assert.Equal(one, GoalPhotos.Best(GoalPhotos.Lost(new System.Collections.Generic.Dictionary<string, string> { ["h"] = "1", ["a"] = "3" })));
                Assert.Equal(-9, GoalPhotos.Lost(new System.Collections.Generic.Dictionary<string, string> { ["no"] = "9" }));
                string off = GoalPhotos.Name("H|A|2027-04-18", "r", "h", "4", "1", "80:08"), late = GoalPhotos.Name("H|A|2027-04-18", "r", "h", "5", "1", "81");
                GoalPhotos.Note(off, 4); GoalPhotos.Note(late, 5);
                Assert.True(GoalPhotos.Save(off, Picture(160, 90), 160, 90) > 500);
                GoalPhotos.CallOff(3);   // goal-photo-v2: offside, our score is 3 again
                Assert.Null(GoalPhotos.Read(off)); Assert.NotNull(GoalPhotos.Read(one)); Assert.Equal(one, GoalPhotos.Best(2));
                Assert.Equal(0, GoalPhotos.Save(late, Picture(160, 90), 160, 90));   // it was still being written
                GoalPhotos.Note(off, 4); Assert.True(GoalPhotos.Save(off, Picture(160, 90), 160, 90) > 500);   // the next one counts
                foreach (var bad in new[] { null, "", "x.jpg", "../../a.jpg", one.Replace("/", "\\"), one.Substring(0, 17) + "../a.jpg", one.Replace(".jpg", ".png") }) Assert.Null(GoalPhotos.File(bad));
                FmFaces.Open("B", "2026-07-13");
                Assert.NotEqual(one.Split('/')[0], GoalPhotos.Name("H|A|2027-04-18", "r", "h", "2", "1", "55")!.Split('/')[0]);
                Assert.NotNull(GoalPhotos.Read(one));   // another save's older report still finds its picture
            }
            finally { GoalPhotos.Root = null; FmFaces.Root = null; FmFaces.Open(null, null); if (Directory.Exists(root)) Directory.Delete(root, true); }
        }
    }
}
