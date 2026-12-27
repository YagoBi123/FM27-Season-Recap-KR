using System;
using System.Collections.Generic;
using System.Linq;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // cast-run-v1 (여기까지 온 길) and cast-enter-v1 (the way in of each competition)
    public class CastRunTests
    {
        private sealed class None : ICastEye { public bool Ready => false; public bool Spot(double x, double y, double high, out float sx, out float sy) { sx = sy = 0; return false; } public bool Man(int side, int no, out double x, out double y) { x = y = 0; return false; } }
        internal static readonly string[] Ids = { "epl", "liga", "bund", "seri", "ucl", "uel", "ecl", "fa", "lc", "cdr", "dfb", "cit", "shield", "sce", "dsc", "sci" };

        internal static CastRun Run(string id, string name, params string[] rows)
        {
            var s = new CastStore.Show { Kind = "run", Title = "여기까지 온 길", Tag = name, League = id };
            foreach (var r in rows) { var p = r.Split('|'); s.Rows.Add(new CastStore.Row { A = p[0], B = p[1], C = p[2], On = int.Parse(p[3]) }); }
            return new CastRun { S = s, Enter = CastEnter.Of(id) };
        }
        internal static CastRun Long(string id, string name) => Run(id, name, "3라운드|2-1||0", "4라운드|3-0||0", "5라운드|1-1|승부차기|0", "8강|||1", "준결승|||2", "결승|||2");
        private static CastInk Ink(CastScene s, float t) { var k = new CastInk(); k.Begin(1456, 818); s.Frame(k, new CastTone(), new None(), t); return k; }

        [Fact]
        public void Every_competition_has_its_way_in_and_no_other()
        {
            foreach (var id in Ids) Assert.NotEqual(CastEnter.Way.None, CastEnter.Of(id).Way);
            Assert.Equal(CastEnter.Way.None, CastEnter.Of("").Way); Assert.Equal(CastEnter.Way.None, CastEnter.Of(null).Way);
            Assert.Equal(16, Ids.Select(CastEnter.Of).Distinct().Count() + (CastEnter.Of("bund") == CastEnter.Of("dsc") ? 1 : 0));
        }

        [Theory] [InlineData(1f, 0f)] [InlineData(1.4f, 30f)] [InlineData(.7f, -10f)]
        public void Nothing_lies_beyond_the_card_and_all_of_it_is_there_at_the_end(float z, float dx)
        {
            foreach (var id in Ids)
            {
                var s = Long(id, "컵"); s.Z = z; s.Dx = dx; int shapes = 0;
                for (float t = 0; t < .7f; t += 1 / 60f)
                {
                    var k = Ink(s, t); var b = k.Body; float x0 = b.X * z + dx, y0 = b.Y * z, x1 = x0 + b.W * z, y1 = y0 + b.H * z;
                    foreach (var one in k.Shapes) for (int i = 0; i < one.Count; i++) { float x = k.Points[one.From + 2 * i], y = k.Points[one.From + 2 * i + 1]; Assert.True(float.IsFinite(x + y) && x > x0 - 1 && x < x1 + 1 && y > y0 - 1 && y < y1 + 1, id + " " + t + " " + x + "," + y); }
                    foreach (var w in k.Words) Assert.InRange(w.A, 0f, 1f); shapes = k.Shapes.Count;
                }
                var plain = Long(id, "컵"); plain.Z = z; plain.Dx = dx; plain.Enter = default; var was = Ink(plain, .7f - CastEnter.Late); Assert.Equal(was.Shapes.Count, shapes);   // the last look has everything
            }
        }

        [Fact]
        public void The_card_opens_steadily_and_no_word_hangs_in_the_air()
        {
            foreach (var id in Ids.Where(i => CastEnter.Of(i).Way is not (CastEnter.Way.Roll or CastEnter.Way.Rise)))
            {
                float far = 0; for (float t = 0; t < CastEnter.Takes; t += .02f)
                {
                    var k = Ink(Long(id, "FA컵"), t); float most = k.Shapes.Count == 0 ? 0 : k.Shapes.Max(s => Enumerable.Range(0, s.Count).Max(i => k.Points[s.From + 2 * i])); Assert.True(most >= far - 7.5f, id + " went back at " + t); far = Math.Max(far, most);
                    foreach (var w in k.Words) if (w.A > .05f) Assert.True((w.Align < 0 ? w.X : w.X + w.W - Math.Min(w.W, CastInk.Em(w.Text) * w.Size)) < most + 1, id + " " + w.Text);
                }
            }
        }

        [Fact]
        public void Words_of_the_way_keep_apart()
        {
            foreach (var s in new[] { Long("fa", "FA컵"), Run("uel", "유로파리그", "PO|6-3|합계|0", "16강|1-1|승부차기|0", "8강||2차전|1", "준결승|||2", "결승|||2"), Run("dfb", "DFB 포칼", "준결승|10-10|승부차기|0", "결승|||1") })
            {
                var k = Ink(s, 5f); var at = k.Words.Where(w => w.A > .5f).Select(w => { float wide = CastInk.Em(w.Text) * w.Size, x = w.Align < 0 ? w.X : w.Align == 0 ? w.X + (w.W - wide) / 2 : w.X + w.W - wide; return (w.Text, X0: x, X1: x + wide, Y0: w.Y - w.Size * .45f, Y1: w.Y + w.Size * .45f, w.Size); }).ToList();
                foreach (var a in at) { Assert.True(a.Size >= 11.5f, a.Text + " " + a.Size); Assert.True(a.X0 >= 14 && a.X1 <= 14 + CastRun.Wide, a.Text); }
                for (int i = 0; i < at.Count; i++) for (int j = i + 1; j < at.Count; j++) Assert.False(at[i].X0 < at[j].X1 && at[j].X0 < at[i].X1 && at[i].Y0 < at[j].Y1 && at[j].Y0 < at[i].Y1, at[i].Text + " over " + at[j].Text);
            }
        }

        [Fact]
        public void The_page_tells_the_competition_and_the_way()
        {
            Assert.True(CastStore.Receive("{\"comp\":{\"m\":\"2029-01-27|A|B\",\"id\":\"fa\"}}")); Assert.Equal("fa", CastStore.CompOf("2029-01-27|A|B")); Assert.Equal("", CastStore.CompOf("2029-01-30|A|C")); Assert.Equal("", CastStore.CompOf(null));
        }

        // SHEET=<file>: what the cards draw, for dev/checks/cases/cast_sheet.js
        [Fact]
        public void The_cards_for_a_look()
        {
            if (Environment.GetEnvironmentVariable("SHEET") is not { Length: > 0 } file) return;
            var all = new List<object>(); bool ways = Environment.GetEnvironmentVariable("WAYS") == "1";
            void Add(CastScene s, float t) { var k = Ink(s, t); all.Add(new { kind = s.Kind, body = new[] { k.Body.X, k.Body.Y, k.Body.W, k.Body.H }, pts = k.Points.ToArray(), shapes = k.Shapes.Select(p => new object[] { p.From, p.Count, p.Rgb, p.A, p.Wide, p.Closed }), pics = k.Pictures.Select(p => new object[] { p.Key, p.X, p.Y, p.W, p.H, p.Round, p.A }), words = k.Words.Select(w => new object[] { w.Text, w.X, w.Y, w.W, w.Size, w.Rgb, w.A, w.Align }) }); }
            if (ways) foreach (var id in Ids) foreach (float t in new[] { .06f, .14f, .24f, .5f }) Add(Long(id, id), t);
            else foreach (var (id, name) in new[] { ("fa", "FA컵"), ("lc", "카라바오컵"), ("cdr", "코파 델 레이"), ("dfb", "DFB 포칼"), ("cit", "코파 이탈리아"), ("ucl", "챔피언스리그"), ("uel", "유로파리그"), ("ecl", "컨퍼런스리그"), ("", "리그컵") })
                Add(id is "ucl" or "uel" or "ecl" ? Run(id, name, "PO|6-3|합계|0", "16강|4-2|합계|0", "8강||2차전|1", "준결승|||2", "결승|||2") : id == "dfb" ? Run(id, name, "16강|2-0||0", "8강|1-1|승부차기|0", "준결승|3-2||0", "결승|||1") : Long(id, name), 5f);
            System.IO.File.WriteAllText(file, System.Text.Json.JsonSerializer.Serialize(all));
        }
    }
}
